"use client";

import { useState } from "react";
import { innovationFinalExam, type ExamModel, type ExamPart, type McqItem, type TrueFalseItem } from "@/content/innovationFinalExam";
import styles from "./InnovationFinalExam.module.css";

type Answers = Record<string, number>;
const arabicNumber = (value: number) => value.toLocaleString("ar-IQ");

function ModelAnswer({ part, label }: { part: ExamPart; label: string }) {
  return <div className={styles.item}>
    <p><b>{label}</b> {part.prompt} <span className={styles.points}>({arabicNumber(part.points)} درجات)</span></p>
    <details><summary>عرض الإجابة النموذجية</summary><ul>{part.modelAnswer.map(line => <li key={line}>{line}</li>)}</ul></details>
  </div>;
}

function Choice({ name, label, checked, state, disabled, onSelect }: { name: string; label: string; checked: boolean; state?: "correct" | "wrong"; disabled: boolean; onSelect: () => void }) {
  return <label data-state={state}><input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} /> {label}</label>;
}

function TrueFalse({ items, answers, checked, onAnswer }: { items: TrueFalseItem[]; answers: Answers; checked: boolean; onAnswer: (key: string, value: number) => void }) {
  return <>{items.map((item, index) => {
    const key = `tf-${index}`, picked = answers[key], correct = item.answer ? 1 : 0;
    const state = (value: number) => !checked ? undefined : value === correct ? "correct" as const : picked === value ? "wrong" as const : undefined;
    return <div className={styles.item} key={key}>
      <p><b>{arabicNumber(index + 1)}.</b> {item.statement}</p>
      <fieldset className={styles.choices} aria-label={`العبارة ${index + 1}`}>
        <Choice name={key} label="صح" checked={picked === 1} state={state(1)} disabled={checked} onSelect={() => onAnswer(key, 1)} />
        <Choice name={key} label="خطأ" checked={picked === 0} state={state(0)} disabled={checked} onSelect={() => onAnswer(key, 0)} />
      </fieldset>
      {checked ? <p className={styles.feedback}>{item.answer ? "العبارة صحيحة" : "العبارة خاطئة"}: {item.rationale}</p> : null}
    </div>;
  })}</>;
}

function Mcq({ items, answers, checked, onAnswer }: { items: McqItem[]; answers: Answers; checked: boolean; onAnswer: (key: string, value: number) => void }) {
  return <>{items.map((item, index) => {
    const key = `mcq-${index}`, picked = answers[key];
    return <div className={styles.item} key={key}>
      <p><b>{arabicNumber(index + 1)}.</b> {item.prompt}</p>
      <fieldset className={styles.choices} aria-label={`السؤال ${index + 1}`}>
        {item.options.map((option, optionIndex) => <Choice key={option} name={key} label={option} checked={picked === optionIndex}
          state={!checked ? undefined : optionIndex === item.correctIndex ? "correct" : picked === optionIndex ? "wrong" : undefined}
          disabled={checked} onSelect={() => onAnswer(key, optionIndex)} />)}
      </fieldset>
      {checked ? <p className={styles.feedback}>{item.rationale}</p> : null}
    </div>;
  })}</>;
}

/** Final-exam practice in the instructor's template; objective sections self-grade, written ones reveal a model answer. */
export function InnovationFinalExam() {
  const { models, template } = innovationFinalExam;
  const [modelId, setModelId] = useState(models[0]!.id);
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState(false);
  const model: ExamModel = models.find(item => item.id === modelId) ?? models[0]!;
  const reset = () => { setAnswers({}); setChecked(false); };
  const objective = (kind: "truefalse" | "mcq") => {
    const section = model.sections.find(item => item.kind === kind);
    if (!section || section.kind === "scenario" || section.kind === "explain") return 0;
    return section.items.reduce((sum, item, index) => {
      const picked = answers[`${kind === "truefalse" ? "tf" : "mcq"}-${index}`];
      const right = "answer" in item ? (item.answer ? 1 : 0) : item.correctIndex;
      return sum + (picked === right ? 1 : 0);
    }, 0);
  };
  const score = objective("truefalse") + objective("mcq");
  return <div className={styles.workspace}>
    <ul className={styles.template} aria-label="قالب الامتحان">
      <li>سؤال السيناريو <b>{arabicNumber(template.scenario)}</b> درجة</li>
      <li>سؤال الشرح والتعداد <b>{arabicNumber(template.explain)}</b> درجة</li>
      <li>سؤال صح/خطأ <b>{arabicNumber(template.truefalse)}</b> درجات</li>
      <li>سؤال اختيار من متعدد <b>{arabicNumber(template.mcq)}</b> درجات</li>
      <li>المجموع <b>{arabicNumber(template.total)}</b> درجة</li>
    </ul>
    <div className={styles.models} role="group" aria-label="نماذج الامتحان">
      {models.map(item => <button type="button" key={item.id} aria-pressed={item.id === modelId} onClick={() => { setModelId(item.id); reset(); }}>{item.title}</button>)}
    </div>
    {model.sections.map(section => <section className={styles.panel} key={section.title}>
      <h3>{section.title}</h3>
      <span className={styles.points}>{arabicNumber(section.points)} درجة · المدة المقترحة للنموذج {arabicNumber(model.minutes)} دقيقة</span>
      {section.kind === "scenario" ? <>
        <div className={styles.scenario}><h4>{section.scenarioTitle}</h4><p>{section.scenario}</p></div>
        {section.parts.map((part, index) => <ModelAnswer key={part.prompt} part={part} label={`${arabicNumber(index + 1)}.`} />)}
      </> : null}
      {section.kind === "explain" ? section.items.map((part, index) => <ModelAnswer key={part.prompt} part={part} label={`${arabicNumber(index + 1)}.`} />) : null}
      {section.kind === "truefalse" ? <TrueFalse items={section.items} answers={answers} checked={checked} onAnswer={(key, value) => setAnswers(current => ({ ...current, [key]: value }))} /> : null}
      {section.kind === "mcq" ? <Mcq items={section.items} answers={answers} checked={checked} onAnswer={(key, value) => setAnswers(current => ({ ...current, [key]: value }))} /> : null}
    </section>)}
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={() => setChecked(true)} disabled={checked}>تصحيح سؤالَي صح/خطأ والاختيار</button>
      <button type="button" onClick={reset}>إعادة المحاولة</button>
      <button type="button" onClick={() => window.print()}>طباعة النموذج</button>
    </div>
    {checked ? <p className={styles.score} role="status">درجتك في الأسئلة الموضوعية: {arabicNumber(score)} من {arabicNumber(template.truefalse + template.mcq)}. أما سؤالا السيناريو والشرح ({arabicNumber(template.scenario + template.explain)} درجة) فقارن إجابتك بالإجابة النموذجية.</p> : null}
  </div>;
}
