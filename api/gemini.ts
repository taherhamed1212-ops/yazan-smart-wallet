import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface AdvisorTransactionInput {
  type: 'expense' | 'income';
  amount: number;
  category: string;
  note: string;
  date: string;
}

interface AdvisorPayload {
  action: 'advisor';
  transactions: AdvisorTransactionInput[];
  monthlyBudget: number;
  currency: string;
  totalSpent: number;
  totalIncome: number;
  categoryBreakdown: Array<{ category: string; amount: number; percentage: number }>;
}

interface AdvisorChatPayload {
  action: 'advisor-chat';
  question: string;
  transactions: AdvisorTransactionInput[];
  monthlyBudget: number;
  currency: string;
  totalSpent: number;
  totalIncome: number;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

interface QuickParsePayload {
  action: 'quick-parse';
  text?: string;
  image?: string;
  mimeType?: string;
}

interface VercelRequestLike {
  method?: string;
  body?: unknown;
  on?: (event: string, listener: (chunk: Buffer | string) => void) => void;
}

interface VercelResponseLike {
  status?: (code: number) => VercelResponseLike;
  json?: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
  statusCode?: number;
  end?: (chunk?: string) => void;
}

const VALID_CATEGORIES = [
  'طعام ومشروبات',
  'مواصلات',
  'فواتير',
  'تسوق',
  'صحة',
  'ترفيه',
  'أخرى',
] as const;

const VALID_CURRENCIES = ['EGP', 'SAR', 'AED', 'USD'] as const;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sendJson(res: VercelResponseLike, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function') {
    const statusResult = res.status(statusCode);
    if (statusResult && typeof statusResult.json === 'function') {
      statusResult.json(payload);
      return;
    }
  }
  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  }
  res.statusCode = statusCode;
  if (typeof res.end === 'function') {
    res.end(JSON.stringify(payload));
  }
}

async function readParsedBody(req: VercelRequestLike): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }

  if (typeof req.on !== 'function') {
    return null;
  }

  return new Promise((resolve) => {
    const chunks: string[] = [];
    let totalBytes = 0;
    const maxBytes = 6 * 1024 * 1024;

    req.on?.('data', (chunk: Buffer | string) => {
      const str = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
      totalBytes += Buffer.byteLength(str, 'utf8');
      if (totalBytes <= maxBytes) {
        chunks.push(str);
      }
    });

    req.on?.('end', () => {
      if (totalBytes > maxBytes || chunks.length === 0) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(chunks.join('')));
      } catch {
        resolve(null);
      }
    });

    req.on?.('error', () => resolve(null));
  });
}

function mapGeminiError(
  err: unknown,
  fallbackMessage: string
): { status: number; body: Record<string, unknown> } {
  const errorMessage = err instanceof Error ? err.message : 'Unknown error';
  console.error('Gemini API error:', errorMessage);

  if (
    errorMessage.includes('403') ||
    errorMessage.includes('PERMISSION_DENIED') ||
    errorMessage.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      body: {
        error: 'تعذر التحقق من صلاحية مفتاح Gemini API على الخادم. يرجى التأكد من إعداده في متغيرات البيئة.',
      },
    };
  }

  if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      body: {
        error: 'تم تجاوز حد الطلبات المؤقت لخدمة الذكاء الاصطناعي. يرجى الانتظار قليلاً والمحاولة مجدداً.',
      },
    };
  }

  return {
    status: 500,
    body: { error: fallbackMessage },
  };
}

async function handleAdvisorTips(
  aiClient: GoogleGenAI,
  body: AdvisorPayload
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!Array.isArray(body.transactions)) {
    return { status: 400, body: { error: 'بيانات المعاملات غير صالحة.' } };
  }

  if (body.transactions.length === 0) {
    return {
      status: 400,
      body: {
        error: 'يرجى إضافة معاملة واحدة على الأقل ليتمكن المستشار الذكي من تحليل إنفاقك.',
      },
    };
  }

  const currency = VALID_CURRENCIES.includes(body.currency as (typeof VALID_CURRENCIES)[number])
    ? body.currency
    : 'EGP';
  const monthlyBudget = Number.isFinite(Number(body.monthlyBudget)) ? Number(body.monthlyBudget) : 0;
  const totalSpent = Number.isFinite(Number(body.totalSpent)) ? Number(body.totalSpent) : 0;
  const totalIncome = Number.isFinite(Number(body.totalIncome)) ? Number(body.totalIncome) : 0;

  const recentTx = body.transactions.slice(0, 40).map((tx) => ({
    type: tx?.type === 'income' ? 'دخل' : 'مصروف',
    amount: Number.isFinite(Number(tx?.amount)) ? Number(tx.amount) : 0,
    category: typeof tx?.category === 'string' ? tx.category.slice(0, 50) : 'أخرى',
    note: typeof tx?.note === 'string' && tx.note.trim() ? tx.note.trim().slice(0, 120) : 'بدون ملاحظة',
    date: typeof tx?.date === 'string' ? tx.date.slice(0, 20) : '',
  }));

  const safeBreakdown = Array.isArray(body.categoryBreakdown)
    ? body.categoryBreakdown.slice(0, 10).map((item) => ({
        category: typeof item?.category === 'string' ? item.category.slice(0, 50) : 'أخرى',
        amount: Number.isFinite(Number(item?.amount)) ? Number(item.amount) : 0,
        percentage: Number.isFinite(Number(item?.percentage)) ? Number(item.percentage) : 0,
      }))
    : [];

  try {
    const prompt = `أنت مستشار مالي شخصي محترف تتحدث العربية بوضوح وواقعية.
حلّل البيانات المالية الفعلية للمستخدم التالية وقدّم:
1. ملخصاً مالياً موجزاً (جملتان كحد أقصى) يصف الوضع الحالي نسبةً إلى الميزانية الشهرية.
2. ثلاث (3) نصائح عملية ومخصصة وقابلة للتنفيذ فوراً لتوفير المال بناءً على الفئات والأرقام الفعلية للمستخدم، مع تقدير واقعي للوفر الشهري المتوقع بالعملة نفسها (${currency}).

البيانات المالية الحالية:
- العملة: ${currency}
- الميزانية الشهرية المحددة: ${monthlyBudget}
- إجمالي المصروفات: ${totalSpent}
- إجمالي الدخل المسجل: ${totalIncome}
- توزيع المصروفات حسب الفئات: ${JSON.stringify(safeBreakdown)}
- أحدث المعاملات (${recentTx.length} معاملة): ${JSON.stringify(recentTx)}

التزم بتقديم 3 نصائح دقيقة ومرتبطة بأرقام المستخدم الفعلية دون مبالغة أو حشو.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'أنت مستشار مالي شخصي موثوق تساعد المستخدمين العرب على ضبط مصاريفهم وبناء عادات ادخار عملية. التزم باللغة العربية الفصحى البسيطة والواضحة وبأرقام واقعية مستمدة من مدخلات المستخدم فقط.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'ملخص موجز من جملتين للوضع المالي الحالي للمستخدم.',
            },
            tips: {
              type: Type.ARRAY,
              description: 'قائمة من 3 نصائح عملية لتوفير المال.',
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: 'عنوان قصير ومباشر للنصيحة.',
                  },
                  description: {
                    type: Type.STRING,
                    description: 'شرح عملي محدد الخطوات مرتبط بفئات إنفاق المستخدم.',
                  },
                  category: {
                    type: Type.STRING,
                    description: 'اسم فئة الإنفاق المستهدفة.',
                  },
                  estimatedMonthlySaving: {
                    type: Type.NUMBER,
                    description: 'التوفير الشهري التقديري كرقم بالعملة المختارة.',
                  },
                  priority: {
                    type: Type.STRING,
                    description: 'أولوية التنفيذ: عالية أو متوسطة.',
                  },
                },
                required: ['title', 'description', 'category', 'estimatedMonthlySaving', 'priority'],
              },
            },
          },
          required: ['summary', 'tips'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        status: 502,
        body: { error: 'لم يرد المستشار الذكي بنص قابل للتحليل. حاول مرة أخرى.' },
      };
    }

    const parsed = JSON.parse(rawText) as { summary?: unknown; tips?: unknown };
    return {
      status: 200,
      body: {
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 3) : [],
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (err: unknown) {
    return mapGeminiError(
      err,
      'حدث خطأ أثناء تحليل معاملاتك عبر الذكاء الاصطناعي. يرجى المحاولة مجدداً.'
    );
  }
}

async function handleAdvisorChat(
  aiClient: GoogleGenAI,
  body: AdvisorChatPayload
): Promise<{ status: number; body: Record<string, unknown> }> {
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    return { status: 400, body: { error: 'اكتب سؤالك للمستشار المالي أولاً.' } };
  }
  if (question.length > 1000) {
    return { status: 400, body: { error: 'السؤال طويل جداً. يرجى اختصاره.' } };
  }
  if (!Array.isArray(body.transactions)) {
    return { status: 400, body: { error: 'بيانات المعاملات غير صالحة.' } };
  }

  const currency = VALID_CURRENCIES.includes(body.currency as (typeof VALID_CURRENCIES)[number])
    ? body.currency
    : 'EGP';
  const monthlyBudget = Number.isFinite(Number(body.monthlyBudget)) ? Number(body.monthlyBudget) : 0;
  const totalSpent = Number.isFinite(Number(body.totalSpent)) ? Number(body.totalSpent) : 0;
  const totalIncome = Number.isFinite(Number(body.totalIncome)) ? Number(body.totalIncome) : 0;
  const recentTransactions = body.transactions.slice(0, 120).map((tx) => ({
    type: tx.type === 'income' ? 'دخل' : 'مصروف',
    amount: Number(tx.amount),
    category: tx.category,
    note: tx.note,
    date: tx.date,
  }));
  const conversation = Array.isArray(body.history)
    ? body.history.slice(-12).map((message) => ({
        role: message.role,
        content: typeof message.content === 'string' ? message.content.slice(0, 1500) : '',
      }))
    : [];

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `أنت مستشار مالي شخصي ذكي يتحدث العربية.
أجب عن سؤال المستخدم اعتماداً حصراً على المعاملات المسجلة أدناه. احسب الأرقام بدقة، واذكر العملة، وكن واضحاً ومباشراً. لا تخترع معاملات أو مبالغ غير موجودة.

البيانات المالية:
- العملة: ${currency}
- الدخل المسجل: ${totalIncome}
- المصروفات المسجلة: ${totalSpent}
- الميزانية الشهرية: ${monthlyBudget}
- المعاملات المسجلة: ${JSON.stringify(recentTransactions)}

سياق المحادثة السابق: ${JSON.stringify(conversation)}

سؤال المستخدم: ${question}

إذا سأل عن شهر معين، استخدم تواريخ المعاملات وقدّر الفترة إن لزم. إذا سأل عن توفير نسبة من الدخل، احسب الرقم بالقيمة المالية واقترح فئات واقعية للاقتطاع.`,
      config: {
        systemInstruction:
          'أنت مستشار مالي عربي تفاعلي. أجب بإجابات موجزة ومفيدة، احسب من البيانات، وقدّم خطة عملية قابلة للتنفيذ.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      return { status: 502, body: { error: 'لم يستطع المستشار توليد إجابة حالياً. حاول مرة أخرى.' } };
    }
    return { status: 200, body: { answer } };
  } catch (err: unknown) {
    return mapGeminiError(err, 'تعذر الإجابة على سؤالك الآن. يرجى المحاولة مرة أخرى.');
  }
}

async function handleQuickParse(
  aiClient: GoogleGenAI,
  body: QuickParsePayload
): Promise<{ status: number; body: Record<string, unknown> }> {
  const rawText = typeof body.text === 'string' ? body.text.trim() : '';
  const imageData =
    typeof body.image === 'string'
      ? body.image.replace(/^data:image\/[^;]+;base64,/, '').replace(/\s/g, '')
      : '';
  const mimeType =
    body.mimeType === 'image/png' || body.mimeType === 'image/jpeg'
      ? body.mimeType
      : 'image/jpeg';

  if (!rawText && !imageData) {
    return {
      status: 400,
      body: { error: 'يرجى كتابة وصف المعاملة أو إضافة صورة فاتورة.' },
    };
  }

  if (rawText.length > 500) {
    return {
      status: 400,
      body: { error: 'النص المدخل طويل جداً. يرجى اختصار وصف المعاملة.' },
    };
  }

  try {
    const imagePrompt = `حلّل هذه الصورة كفاتورة أو إيصال باللغة العربية، واستخرج مبلغ المعاملة والفئة والوصف.
القواعد نفسها: expense للمصروفات أو income للدخل؛ amount رقم موجب؛ category واحدة فقط من القائمة المحددة.`;
    const prompt = `استخرج تفاصيل المعاملة المالية من الجملة العربية التالية: "${rawText}"

القواعد:
- type: يجب أن تكون "expense" للمصروفات أو "income" للدخل (مثل راتب، مكافأة، أرباح، دخل، تحويل وارد). الافتراضي "expense".
- amount: رقم موجب يمثل المبلغ (حوّل الأرقام العربية الهندية مثل ١٥٠ إلى أرقام إنجليزية 150). إذا لم يوجد مبلغ واضح اجعل القيمة 0.
- category: اختر فئة واحدة فقط بالضبط من القائمة التالية:
  "طعام ومشروبات" | "مواصلات" | "فواتير" | "تسوق" | "صحة" | "ترفيه" | "أخرى"
- note: وصف مختصر وأنيق باللغة العربية للمعاملة بدون تكرار الرقم.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: imageData
        ? [
            {
              role: 'user',
              parts: [
                { inlineData: { data: imageData, mimeType } },
                { text: imagePrompt },
              ],
            },
          ]
        : prompt,
      config: {
        systemInstruction:
          'أنت محلل نصوص مالية ذكي وسريع باللغة العربية. استخرج الحقول المطلوبة بدقة تامة بصيغة JSON.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: {
              type: Type.STRING,
              description: 'expense أو income',
            },
            amount: {
              type: Type.NUMBER,
              description: 'المبلغ المستخرج كرقم موجب، أو 0 إذا لم يوجد مبلغ.',
            },
            category: {
              type: Type.STRING,
              description:
                'واحدة من: طعام ومشروبات، مواصلات، فواتير، تسوق، صحة، ترفيه، أخرى',
            },
            note: {
              type: Type.STRING,
              description: 'ملاحظة مختصرة تصف المعاملة.',
            },
          },
          required: ['type', 'amount', 'category', 'note'],
        },
      },
    });

    const jsonText = (response.text ?? '').trim();
    if (!jsonText) {
      return {
        status: 502,
        body: { error: 'لم يتمكن الذكاء الاصطناعي من قراءة الجملة. حاول مجدداً.' },
      };
    }

    const parsed = JSON.parse(jsonText) as {
      amount?: unknown;
      category?: unknown;
      type?: unknown;
      note?: unknown;
    };
    const amount = Number(parsed.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        status: 422,
        body: {
          error: 'لم نتمكن من تحديد المبلغ بوضوح. اكتب المبلغ مع الوصف أو استخدم صورة أوضح.',
        },
      };
    }

    const category = VALID_CATEGORIES.includes(
      parsed.category as (typeof VALID_CATEGORIES)[number]
    )
      ? (parsed.category as string)
      : 'أخرى';
    const type = parsed.type === 'income' ? 'income' : 'expense';
    const note =
      typeof parsed.note === 'string' && parsed.note.trim()
        ? parsed.note.trim()
        : imageData
          ? 'فاتورة أو إيصال'
          : rawText;

    return {
      status: 200,
      body: {
        type,
        amount: Math.round(amount * 100) / 100,
        category,
        note,
      },
    };
  } catch (err: unknown) {
    return mapGeminiError(
      err,
      'حدث خطأ أثناء تحليل الإدخال السريع. يرجى المحاولة مرة أخرى.'
    );
  }
}

export async function processGeminiRequest(
  rawBody: unknown
): Promise<{ status: number; body: Record<string, unknown> }> {
  const aiClient = getAiClient();
  if (!aiClient) {
    return {
      status: 503,
      body: {
        error: 'مفتاح Gemini API غير مُعدّ حالياً. يرجى التحقق من إعدادات البيئة في المنصة.',
      },
    };
  }

  if (!rawBody || typeof rawBody !== 'object') {
    return {
      status: 400,
      body: { error: 'طلب غير صالح.' },
    };
  }

  const payload = rawBody as
    | Partial<AdvisorPayload>
    | Partial<AdvisorChatPayload>
    | Partial<QuickParsePayload>;

  if (payload.action === 'advisor') {
    return handleAdvisorTips(aiClient, payload as AdvisorPayload);
  }

  if (payload.action === 'advisor-chat') {
    return handleAdvisorChat(aiClient, payload as AdvisorChatPayload);
  }

  if (payload.action === 'quick-parse') {
    return handleQuickParse(aiClient, payload as QuickParsePayload);
  }

  return {
    status: 400,
    body: { error: 'نوع العملية غير مدعوم. يجب تحديد action بشكل صحيح.' },
  };
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method !== 'POST') {
    if (typeof res.setHeader === 'function') {
      res.setHeader('Allow', 'POST');
    }
    sendJson(res, 405, { error: 'Method Not Allowed. Use POST.' });
    return;
  }

  const body = await readParsedBody(req);
  const result = await processGeminiRequest(body);
  sendJson(res, result.status, result.body);
}
