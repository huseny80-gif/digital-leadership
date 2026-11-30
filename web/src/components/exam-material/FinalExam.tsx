"use client";

import { useState } from "react";
import { finalExamTotal, type FinalExamModel, type McqItem, type SubjectFinalExam, type TrueFalseItem } from "@/content/finalExams";
import styles from "./FinalExam.module.css";

type Answers = Record<string, number>;
const num = (value: number) => value.toLocaleString("ar-IQ");

function Choice({ name, label, checked, state, disabled, onSelect }: { name: string; label: string; checked: boolean; state?: "correct" | "wrong"; disabled: boolean; onSelect: () => void }) {
  return <label data-state={state}><input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} /> {label}</label>;
}

function AnswerBox({ lines }: { lines: string[] }) {
  return <details className={styles.answer}><summary>عرض الإجابة النموذجية</summary><ul>{lines.map(line => <li key={line}>{line}</li>)}</ul></details>;
}

function Mcq({ items, answers, checked, onAnswer }: { items: McqItem[]; answers: Answers; checked: boolean; onAnswer: (key: string, value: number) => void }) {
  return <>{items.map((item, index) => {
    const key = `mcq-${index}`, picked = answers[key];
    return <div className={styles.item} key={key}>
      <p><b>{num(index + 1)}.</b> {item.prompt}</p>
      <fieldset className={styles.choices} aria-label={`سؤال الاختيار ${index + 1}`}>
        {item.options.map((option, optionIndex) => <Choice key={option} name={key} label={`${"أبجد"[optionIndex]}) ${option}`} checked={picked === optionIndex}
          state={!checked ? undefined : optionIndex === item.correctIndex ? "correct" : picked === optionIndex ? "wrong" : undefined}
          disabled={checked} onSelect={() => onAnswer(key, optionIndex)} />)}
      </fieldset>
      {checked ? <p className={styles.feedback}>{item.rationale}</p> : null}
    </div>;
  })}</>;
}

function TrueFalse({ items, answers, checked, onAnswer }: { items: TrueFalseItem[]; answers: Answers; checked: boolean; onAnswer: (key: string, value: number) => void }) {
  return <>{items.map((item, index) => {
    const key = `tf-${index}`, picked = answers[key], correct = item.answer ? 1 : 0;
    const state = (value: number) => !checked ? undefined : value === correct ? "correct" as const : picked === value ? "wrong" as const : undefined;
    return <div className={styles.item} key={key}>
      <p><b>{num(index + 1)}.</b> {item.statement}</p>
      <fieldset className={styles.choices} aria-label={`العبارة ${index + 1}`}>
        <Choice name={key} label="صح" checked={picked === 1} state={state(1)} disabled={checked} onSelect={() => onAnswer(key, 1)} />
        <Choice name={key} label="خطأ" checked={picked === 0} state={state(0)} disabled={checked} onSelect={() => onAnswer(key, 0)} />
      </fieldset>
      {checked ? <p className={styles.feedback}>{item.answer ? "العبارة صحيحة" : "العبارة خاطئة"}: {item.rationale}</p> : null}
    </div>;
  })}</>;
}

function PaperHeader({ subjectTitle, minutes }: { subjectTitle: string; minutes: number }) {
  const hours = minutes === 60 ? "ساعة واحدة" : `${num(minutes)} دقيقة`;
  return <header className={styles.paperHeader}>
    <p>الأمانة العامة لمجلس الوزراء</p>
    <p>دائرة المعهد العالي لإعداد وتأهيل القادة</p>
    <p>الدبلوم العالي المهني في القيادة الرقمية / الدورة الأولى</p>
    <h2>امتحان مادة {subjectTitle}</h2>
    <p>وقت الامتحان: {hours}</p>
    <div className={styles.fields} aria-label="بيانات الطالب">
      <span>اسم الطالب: <i /></span><span>الشعبة: <i /></span><span>التوقيع: <i /></span>
    </div>
  </header>;
}

/** Final-exam paper in the institute's official template; objective sections self-grade, written ones reveal a model answer. */
export function FinalExam({ exam }: { exam: SubjectFinalExam }) {
  const { models, subjectTitle } = exam;
  const [modelId, setModelId] = useState(models[0]!.id);
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState(false);
  const model: FinalExamModel = models.find(item => item.id === modelId) ?? models[0]!;
  const reset = () => { setAnswers({}); setChecked(false); };
  const onAnswer = (key: string, value: number) => setAnswers(current => ({ ...current, [key]: value }));
  const score = model.q3.items.reduce((sum, item, index) => sum + (answers[`mcq-${index}`] === item.correctIndex ? 1 : 0), 0)
    + model.q4.items.reduce((sum, item, index) => sum + (answers[`tf-${index}`] === (item.answer ? 1 : 0) ? 1 : 0), 0);
  const objectiveMax = model.q3.points + model.q4.points;
  return <div className={styles.workspace}>
    <ul className={styles.template} aria-label="قالب الامتحان">
      <li>السؤال الأول: سيناريو <b>{num(model.q1.points)}</b> درجة</li>
      <li>السؤال الثاني: شرح ومناقشة <b>{num(model.q2.points)}</b> درجة</li>
      <li>السؤال الثالث: اختيار من متعدد <b>{num(model.q3.points)}</b> درجات</li>
      <li>السؤال الرابع: صح/خطأ <b>{num(model.q4.points)}</b> درجات</li>
      <li>المجموع <b>{num(finalExamTotal(model))}</b> درجة</li>
    </ul>
    {models.length > 1 ? <div className={styles.models} role="group" aria-label="نماذج الامتحان">
      {models.map(item => <button type="button" key={item.id} aria-pressed={item.id === modelId} onClick={() => { setModelId(item.id); reset(); }}>{item.title}</button>)}
    </div> : null}
    <article className={styles.paper}>
      <PaperHeader subjectTitle={subjectTitle} minutes={model.minutes} />
      <p className={styles.note}><b>ملاحظة:</b> أجب عن فرع واحد فقط من السؤال الأول، وعن ثلاثة فروع فقط من السؤال الثاني، وعن جميع فقرات السؤالين الثالث والرابع.</p>

      <section className={styles.panel} aria-labelledby="fx-q1">
        <h3 id="fx-q1">السؤال الأول ({num(model.q1.points)} درجة): {model.q1.instruction}</h3>
        {model.q1.options.map(option => <div className={styles.scenario} key={option.label}>
          <h4>{option.label}) {option.title}</h4>
          <p>{option.scenario}</p>
          <ol>{option.requirements.map(line => <li key={line}>{line}</li>)}</ol>
          <AnswerBox lines={option.modelAnswer} />
        </div>)}
      </section>

      <section className={styles.panel} aria-labelledby="fx-q2">
        <h3 id="fx-q2">السؤال الثاني ({num(model.q2.points)} درجة): {model.q2.instruction}</h3>
        {model.q2.items.map(item => <div className={styles.item} key={item.label}>
          <p><b>{item.label})</b> {item.prompt}</p>
          <AnswerBox lines={item.modelAnswer} />
        </div>)}
      </section>

      <section className={styles.panel} aria-labelledby="fx-q3">
        <h3 id="fx-q3">السؤال الثالث ({num(model.q3.points)} درجات): {model.q3.instruction}</h3>
        <Mcq items={model.q3.items} answers={answers} checked={checked} onAnswer={onAnswer} />
      </section>

      <section className={styles.panel} aria-labelledby="fx-q4">
        <h3 id="fx-q4">السؤال الرابع ({num(model.q4.points)} درجات): {model.q4.instruction}</h3>
        <TrueFalse items={model.q4.items} answers={answers} checked={checked} onAnswer={onAnswer} />
      </section>
      <p className={styles.closing}>مع تمنياتي لكم بالنجاح والتوفيق</p>
    </article>
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={() => setChecked(true)} disabled={checked}>تصحيح السؤالين الثالث والرابع</button>
      <button type="button" onClick={reset}>إعادة المحاولة</button>
      <button type="button" onClick={() => window.print()}>طباعة ورقة الامتحان</button>
    </div>
    {checked ? <p className={styles.score} role="status">درجتك في الأسئلة الموضوعية: {num(score)} من {num(objectiveMax)}. أما السؤالان الأول والثاني ({num(model.q1.points + model.q2.points)} درجة) فقارن إجابتك بالإجابة النموذجية.</p> : null}
  </div>;
}
