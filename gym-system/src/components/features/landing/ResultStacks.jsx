import React, { useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const Word = ({ children, progress, range, isHighlighted, highlightColor }) => {
  const opacity = useTransform(progress, range, [0.18, 1]);
  const scale = useTransform(progress, range, isHighlighted ? [0.95, 1.12] : [1, 1]);

  return (
    <motion.span
      style={{
        opacity,
        scale,
        display: "inline-block",
        marginRight: "0.28em",
        color: isHighlighted ? highlightColor : "inherit",
      }}
    >
      {children}
    </motion.span>
  );
};

/** Heading that inks in word by word as it scrolls into view. */
const ScrollTitle = ({ text, highlight, highlightColor }) => {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.95", "start 0.5"],
  });
  const words = text.split(" ");

  return (
    <h2 ref={ref} className="lp-reveal-title">
      {reduced
        ? words.map((w, i) => (
            <span
              key={`${w}-${i}`}
              style={{
                display: "inline-block",
                marginRight: "0.28em",
                transform: w === highlight ? "scale(1.12)" : "none",
                color: w === highlight ? highlightColor : "inherit",
              }}
            >
              {w}
            </span>
          ))
        : words.map((w, i) => (
            <Word
              key={`${w}-${i}`}
              progress={scrollYProgress}
              range={[i / words.length, (i + 1) / words.length]}
              isHighlighted={w === highlight}
              highlightColor={highlightColor}
            >
              {w}
            </Word>
          ))}
    </h2>
  );
};

/** Signature moment: a fanned card stack with arrows, dots, swipe and arrow keys. */
const ResultsStack = ({ items }) => {
  const [active, setActive] = useState(0);
  const startX = useRef(null);
  const count = items.length;
  const go = (step) => setActive((a) => (a + step + count) % count);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };
  const onPointerUp = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  return (
    <section className="lp-section lp-paper">
      <div className="lp-wrap" style={{ textAlign: "center" }}>
        <p className="lp-eyebrow">Verified Transformations</p>
        <ScrollTitle
          text="Real Members. Measurable  Grit."
          highlight="Measurable"
          highlightColor="#84cc16"
        />
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="Member transformations"
          onKeyDown={onKeyDown}
        >
          <div
            className="lp-stack"
            aria-live="polite"
            onPointerDown={(e) => {
              startX.current = e.clientX;
            }}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              startX.current = null;
            }}
          >
            {items.map((t, i) => {
              const pos = (i - active + count) % count;
              return (
                <article
                  key={t.name}
                  data-pos={pos}
                  aria-hidden={pos !== 0}
                  style={{ textAlign: "left" }}
                >
                  <div
                    style={{ display: "flex", gap: 4 }}
                    role="img"
                    aria-label="5 out of 5 stars"
                  >
                    {[...Array(5)].map((_, s) => (
                      <Star key={s} size={18} fill="currentColor" />
                    ))}
                  </div>
                  <div>
                    <p className="lp-stack__result">{t.result}</p>
                    <p
                      style={{
                        marginTop: "1rem",
                        fontSize: "var(--fs-sm)",
                        lineHeight: 1.6,
                      }}
                    >
                      Consistent attendance, custom macro targets, and
                      progressive overload tracked inside IRONPULSE.
                    </p>
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid currentColor",
                      paddingTop: "1rem",
                    }}
                  >
                    <p style={{ fontWeight: 700 }}>{t.name}</p>
                    <p style={{ fontSize: "var(--fs-sm)" }}>{t.plan}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="lp-controls">
            <button
              className="lp-arrow"
              onClick={() => go(-1)}
              aria-label="Previous transformation"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="lp-dots">
              {items.map((t, i) => (
                <button
                  key={t.name}
                  onClick={() => setActive(i)}
                  aria-current={i === active}
                  aria-label={`Show ${t.name}`}
                >
                  <i />
                </button>
              ))}
            </div>
            <button
              className="lp-arrow"
              onClick={() => go(1)}
              aria-label="Next transformation"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ResultsStack;
