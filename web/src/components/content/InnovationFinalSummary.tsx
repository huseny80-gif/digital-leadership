import { innovationFinalSummary } from "@/content/innovationFinalSummary";
import styles from "./InnovationFinalSummary.module.css";

const arabicNumber = (value: number) => value.toLocaleString("ar-IQ");

/** Static approved summary; the source PDF's lecture and page numbers are shown so each point can be traced. */
export function InnovationFinalSummary() {
  const { lectures, subtitle, pdfPages } = innovationFinalSummary;
  return <div className={styles.workspace}>
    <header className={styles.intro}>
      <h2>{innovationFinalSummary.title}</h2>
      <p>{subtitle}. الملخص المعتمد للمراجعة قبل الامتحان النهائي، ويقع في {arabicNumber(pdfPages)} صفحة في أصله، مرتّباً بحسب المحاضرات. اضغط على المحاضرة لعرض محتواها.</p>
    </header>
    <nav className={styles.index} aria-label="فهرس المحاضرات">
      {lectures.map(lecture => <a key={lecture.number} href={`#final-summary-lecture-${lecture.number}`}>المحاضرة {arabicNumber(lecture.number)}</a>)}
    </nav>
    {lectures.map(lecture => <details className={styles.lecture} id={`final-summary-lecture-${lecture.number}`} key={lecture.number}>
      <summary><span className={styles.number}>{arabicNumber(lecture.number)}</span><h3>{lecture.title}</h3><span className={styles.pages}>الصفحات {lecture.pages}</span></summary>
      <div className={styles.body}>
        {lecture.sections.map(section => <section className={styles.section} key={section.heading}>
          <h4>{section.heading}<small>ص {arabicNumber(section.page)}</small></h4>
          {section.blocks.map((block, index) => {
            if (block.type === "p") return <p key={index}>{block.text}</p>;
            if (block.type === "ul") return <ul key={index}>{block.items.map(item => <li key={item}>{item}</li>)}</ul>;
            return <div className={styles.tableWrap} key={index}><table>
              <thead><tr>{block.head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
              <tbody>{block.rows.map(row => <tr key={row.join("|")}>{row.map((cell, i) => i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}</tbody>
            </table></div>;
          })}
        </section>)}
      </div>
    </details>)}
  </div>;
}
