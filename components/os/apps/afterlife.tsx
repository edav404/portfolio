"use client";

import { useOsStatic } from "../os-context";
import styles from "./media.module.css";

export default function Afterlife() {
  const { easterEgg: t } = useOsStatic().copy;
  return (
    <section className={styles.player} aria-label={t.radio}>
      <div className={styles.titlebar}><strong>A7X</strong><span>{t.radio}</span></div>
      <div className={styles.screen}>
        <span className={styles.cover} aria-hidden="true">♫</span>
        <div className={styles.info}>
          <strong className={styles.track}>Afterlife</strong>
          <p className={styles.artist}>Avenged Sevenfold</p>
          <p className={styles.artist}>{t.afterlifeNote}</p>
        </div>
      </div>
      <div className={styles.footer}>
        <a href="https://www.youtube.com/watch?v=HIRNdveLnJI" target="_blank" rel="noopener noreferrer">{t.listen} · YouTube</a>
      </div>
    </section>
  );
}
