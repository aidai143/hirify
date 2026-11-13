import "server-only";
import type { Persona } from "../personas";
import { LAST_QUESTION, QUESTION_BANK } from "../questions";
import type { AnswerPair, CharacterId, PlanStep, Review, ReviewAnswer } from "../types";
import type { TurnKind } from "./prompts";

// Prepared content for the clickable prototype (agreed 2026-11-06). Not model output.

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

type AnswerTraits = { words: number; hasNumber: boolean; hasExample: boolean; hasI: boolean; asksBack: boolean };

function traits(answer: string): AnswerTraits {
  const text = answer.toLowerCase();
  // \b does not work with Cyrillic in JS regex, so word edges are spelled out.
  const word = (w: string) => new RegExp(`(^|[^а-яё])${w}([^а-яё]|$)`).test(text);
  return {
    words: answer.split(/\s+/).filter(Boolean).length,
    hasNumber: /\d/.test(answer),
    hasExample: /(например|когда|проект|случа|однажды|в команде|на практике)/.test(text),
    hasI: ["я", "мне", "меня", "мой", "моя", "мои", "моё"].some(word),
    asksBack: answer.includes("?"),
  };
}

function questionText(step: PlanStep): string {
  if (step.kind === "followup") return "";
  const q = QUESTION_BANK[step.question];
  return /[?.!]$/.test(q) ? q : `${q}.`;
}

const FOLLOWUP: Record<CharacterId, string> = {
  friendly: "А можете рассказать чуть подробнее, как это было?",
  strict: "Конкретнее, пожалуйста: какой был результат и что сделали лично вы?",
  hurried: "Пример. Одним предложением.",
};

function reaction(characterId: CharacterId, t: AnswerTraits): string {
  switch (characterId) {
    case "friendly":
      if (t.words < 8)
        return pick([
          "Спасибо! Можно было и подробнее, но давайте дальше.",
          "Хорошо, спасибо. В следующий раз не стесняйтесь рассказать больше.",
          "Понятно. Мне было бы интересно услышать чуть больше деталей, но идём дальше.",
        ]);
      return pick(["Спасибо, это интересно.", "Здорово, спасибо, что поделились.", "Понятно, спасибо за ответ."]);
    case "strict":
      if (t.words < 8) return pick(["Слишком общо.", "Коротко. Мне нужно больше фактов.", "Это ни о чём не говорит. Дальше."]);
      if (!t.hasNumber && !t.hasExample) return "Принято. Но мне не хватило конкретики.";
      return pick(["Принято.", "Ясно."]);
    case "hurried":
      if (t.words > 60) return pick(["Так, давайте короче. Понятно.", "Стоп-стоп, суть ясна."]);
      return pick(["Ясно, дальше.", "Окей, следующий."]);
  }
}

const GOODBYE: Record<CharacterId, string> = {
  friendly: "Спасибо большое за разговор! Было приятно познакомиться, мы с вами свяжемся. Удачи!",
  strict: "На этом всё. Спасибо, о результатах сообщим.",
  hurried: "Всё, спасибо, мне пора бежать. Напишем!",
};

const EARLY_GOODBYE: Record<CharacterId, string> = {
  friendly: "Конечно, ничего страшного. Спасибо, что пришли, удачи вам!",
  strict: "Понятно. Интервью завершено, спасибо.",
  hurried: "Окей, без проблем. Спасибо, до связи!",
};

// "Руководитель отдела подбора" reads mid-sentence as "руководитель…"; abbreviations like "HR-менеджер" stay as is.
function roleInSentence(role: string): string {
  return /^[А-ЯЁ][а-яё]/.test(role) ? role[0].toLowerCase() + role.slice(1) : role;
}

export function demoReply(
  turn: TurnKind,
  characterId: CharacterId,
  persona: Persona,
  lastAnswer: string,
  lastStep: PlanStep | undefined,
): string {
  const t = traits(lastAnswer);
  switch (turn.kind) {
    case "greeting": {
      const q = questionText(turn.step);
      if (characterId === "friendly")
        return `Здравствуйте! Я ${persona.name}, ${roleInSentence(persona.role)}. Рады вас видеть, не волнуйтесь: у нас несколько простых вопросов. ${q}`;
      if (characterId === "strict")
        return `Добрый день. ${persona.name}, ${roleInSentence(persona.role)}. У нас несколько вопросов, отвечайте по существу. ${q}`;
      return `Здравствуйте, я ${persona.name.split(" ")[0]}, ${roleInSentence(persona.role)}. Времени немного, так что сразу к делу. ${q}`;
    }
    case "ask": {
      const next = turn.step.kind === "followup" ? FOLLOWUP[characterId] : questionText(turn.step);
      return `${reaction(characterId, t)} ${next}`;
    }
    case "final": {
      const answeredQuestions =
        lastStep?.kind === "main" && lastStep.question === LAST_QUESTION && t.asksBack
          ? "Хороший вопрос, подробности обсудим на следующем этапе. "
          : "";
      return answeredQuestions + GOODBYE[characterId];
    }
    case "farewell":
      return EARLY_GOODBYE[characterId];
  }
}

// --- Template review ---------------------------------------------------------

type Tip = { better: string; example: string };

const TIPS: Record<number, Tip> = {
  0: {
    better:
      "Используйте схему «настоящее, прошлое, будущее»: кто вы сейчас, какой опыт уже есть и почему пришли на эту позицию. Уложитесь в 60–90 секунд.",
    example:
      "Я учусь на 3 курсе по направлению «Менеджмент в IT». За последний год у меня два учебных проекта: Telegram-бот для записи к репетитору и сайт студенческого клуба. В обоих отвечаю за задачи и сроки. Сейчас ищу стажировку, чтобы поработать в настоящей команде.",
  },
  1: {
    better: "Назовите момент, когда сфера вас зацепила, и свяжите его с тем, что вы уже делаете.",
    example:
      "Мне нравится, когда задача превращается в работающий продукт. Впервые это получилось на учебном проекте: боте, которым реально пользуются одногруппники. С тех пор хочется делать такое профессионально.",
  },
  2: {
    better:
      "Расскажите по схеме STAR: ситуация, задача, ваши действия, результат. Главное — что сделали лично вы и чем всё закончилось.",
    example:
      "В команде из четырёх человек мы делали бота для записи к репетитору. Моя часть — расписание и напоминания через Google Sheets и Telegram. Итог: ботом пользуются 30 учеников, пропусков занятий стало меньше.",
  },
  3: {
    better: "Приведите реальную ошибку, покажите, как исправили, и какой вывод сделали. Не говорите, что ошибок не бывает.",
    example:
      "На проекте мы не успели к сроку, потому что оценили задачу на глаз. Теперь разбиваю работу на маленькие шаги и сверяюсь со сроком каждые два дня.",
  },
  4: {
    better: "Сильную сторону подтвердите примером, слабую назовите честно и скажите, что делаете, чтобы её подтянуть.",
    example:
      "Сильная сторона — довожу дела до конца: оба учебных проекта сданы в срок. Слабая — иногда беру слишком много задач. Сейчас учусь планировать неделю заранее и говорить «нет».",
  },
  5: {
    better:
      "Свяжите две-три свои сильные стороны с тем, что нужно на этой позиции. Говорите о пользе для команды, а не о себе вообще.",
    example:
      "У меня уже есть опыт доводить небольшие продукты до работающего состояния, я быстро осваиваю новые инструменты и не боюсь задавать вопросы. Для стажёра это значит меньше времени на раскачку.",
  },
  6: {
    better: "Покажите направление роста, связанное с этой сферой. Точный план не нужен, нужен понятный вектор.",
    example:
      "Через три года хочу самостоятельно вести небольшие проекты: от задачи до запуска. Стажировка — первый шаг, чтобы понять, как это устроено в настоящей команде.",
  },
  7: {
    better:
      "Задайте один-два вопроса о работе: задачи стажёра, обучение, как оценивают результат. Ответ «вопросов нет» звучит как отсутствие интереса.",
    example: "Да: какие задачи стажёр получает в первый месяц? И как вы понимаете, что стажировка прошла успешно?",
  },
};

const FOLLOWUP_TIP: Tip = {
  better: "На уточнение отвечайте коротко и по делу: один пример, одна цифра или один результат.",
  example: "Например, за две недели мы сократили время ответа бота с пяти секунд до двух.",
};

function reviewAnswer(pair: AnswerPair): ReviewAnswer {
  const t = traits(pair.answer);
  const tip = pair.step.kind === "main" ? TIPS[pair.step.question] : FOLLOWUP_TIP;

  if (pair.step.kind === "main" && pair.step.question === LAST_QUESTION) {
    return t.asksBack
      ? { good: "Вы задали свой вопрос: это показывает интерес к работе.", weak: "Можно задать ещё один вопрос — о задачах или обучении.", ...tip }
      : { good: "Вы спокойно завершили интервью.", weak: "Вопросов к компании не прозвучало, а это может выглядеть как отсутствие интереса.", ...tip };
  }

  let good: string;
  if (t.words >= 40 && (t.hasNumber || t.hasExample)) good = "Развёрнутый ответ с конкретикой: HR видит не только слова, но и подтверждение.";
  else if (t.hasNumber) good = "Есть цифры, и это сразу делает ответ убедительнее.";
  else if (t.hasExample) good = "Вы опираетесь на пример из опыта, а не на общие слова.";
  else if (t.words >= 20) good = "Вы ответили по теме и не ушли в сторону.";
  else good = "Вы не растерялись и ответили на вопрос.";

  let weak: string;
  if (t.words < 12) weak = "Ответ слишком короткий: HR не успевает понять, что за ним стоит.";
  else if (!t.hasNumber && !t.hasExample) weak = "Не хватает конкретики: нет примера, цифры или результата.";
  else if (t.words > 150) weak = "Ответ длинный, и главное в нём теряется. Постарайтесь уложиться в 4–6 предложений.";
  else if (!t.hasI) weak = "Не видно вашего личного вклада: говорите, что сделали именно вы.";
  else weak = "Можно сильнее подчеркнуть результат: чем закончилась история.";

  return { good, weak, ...tip };
}

export function demoReview(pairs: AnswerPair[], planLength: number, endedEarly: boolean): Review {
  if (pairs.length === 0) {
    return {
      summary: "Интервью завершилось до первого ответа, поэтому разбирать пока нечего. Попробуйте пройти его ещё раз.",
      answers: [],
      demo: true,
    };
  }
  const all = pairs.map((p) => traits(p.answer));
  const short = all.filter((t) => t.words < 12).length;
  const vague = all.filter((t) => !t.hasNumber && !t.hasExample).length;
  const half = pairs.length / 2;

  const opening = `Вы ответили на ${pairs.length} из ${planLength} вопросов${endedEarly ? " и завершили интервью досрочно" : ""}.`;
  const main =
    short > half
      ? "Чаще всего ответы были слишком короткими: HR не успевал понять ваш опыт."
      : vague > half
        ? "Главное, что стоит добавить, — конкретику: примеры, цифры и результаты."
        : "Ответы в целом по делу, следующий шаг — сделать их ещё конкретнее.";
  return {
    summary: `${opening} ${main} Попробуйте ещё раз: HR в следующий раз может оказаться другим.`,
    answers: pairs.map(reviewAnswer),
    demo: true,
  };
}
