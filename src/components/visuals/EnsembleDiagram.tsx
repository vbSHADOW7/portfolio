import { caseStudies } from "@/content/content";
import { Reveal } from "../Reveal";
import { PlayStoreIcon } from "../icons";
import { Edge, Node, at } from "./parts";
import styles from "./diagrams.module.css";

const CAPTION = ["80–83% test accuracy, 7–10 points", "above the best single model"];
const MODELS = ["MobileNet", "EfficientNet", "ConvNeXt-Tiny"];
const TITLE = "LeafAid model ensemble";
const DESC =
  "A leaf photo goes to three models, MobileNet, EfficientNet and ConvNeXt-Tiny. Their predictions are combined in an ensemble, which outputs one of 84 disease classes. The ensemble reached 80–83% test accuracy, 7–10 points above the best single model.";

export function EnsembleDiagram({ id = "ens" }: { id?: string }) {
  const play = caseStudies
    .find((c) => c.slug === "leafaid")
    ?.links.find((l) => l.href.includes("play.google"));
  return (
    <Reveal mode="plain" className={styles.figure}>
      {/* Wide layout */}
      <svg
        viewBox="0 0 760 400"
        className={`${styles.svg} ${styles.wideOnly}`}
        role="img"
        aria-labelledby={`${id}-t ${id}-d`}
      >
        <title id={`${id}-t`}>{TITLE}</title>
        <desc id={`${id}-d`}>{DESC}</desc>
        {[92, 200, 308].map((cy, k) => (
          <Edge key={`in${k}`} d={`M144 200 C 182 200 176 ${cy} 214 ${cy}`} delay={150 + k * 60} />
        ))}
        {[92, 200, 308].map((cy, k) => (
          <Edge
            key={`out${k}`}
            d={`M390 ${cy} C 428 ${cy} 422 200 460 200`}
            accent
            delay={520 + k * 50}
          />
        ))}
        <Edge d="M592 200 L626 200" accent delay={820} />
        <Node x={16} y={172} w={128} h={56} lines={["Leaf photo"]} delay={0} />
        {MODELS.map((m, k) => (
          <Node key={m} x={214} y={66 + k * 108} w={176} h={52} lines={[m]} delay={260 + k * 70} />
        ))}
        <Node x={460} y={170} w={132} h={60} lines={["Ensemble"]} kind="hl" size={16} delay={640} />
        <Node x={626} y={164} w={120} h={72} lines={["84 disease", "classes"]} delay={860} />
        <g className={styles.fade} style={at(980)}>
          {CAPTION.map((t, i) => (
            <text
              key={t}
              x={746}
              y={272 + i * 22}
              textAnchor="end"
              fontSize={14}
              className={styles.muted}
            >
              {t}
            </text>
          ))}
        </g>
      </svg>

      {/* Tall layout (phones) */}
      <svg
        viewBox="0 0 360 560"
        className={`${styles.svg} ${styles.tallOnly}`}
        role="img"
        aria-labelledby={`${id}-tt ${id}-td`}
      >
        <title id={`${id}-tt`}>{TITLE}</title>
        <desc id={`${id}-td`}>{DESC}</desc>
        {[62, 180, 298].map((cx, k) => (
          <Edge key={`in${k}`} d={`M180 68 C 180 110 ${cx} 108 ${cx} 150`} delay={150 + k * 60} />
        ))}
        {[62, 180, 298].map((cx, k) => (
          <Edge
            key={`out${k}`}
            d={`M${cx} 200 C ${cx} 236 180 232 180 268`}
            accent
            delay={520 + k * 50}
          />
        ))}
        <Edge d="M180 326 L180 384" accent delay={820} />
        <Node x={116} y={16} w={128} h={52} lines={["Leaf photo"]} size={14} />
        {MODELS.map((m, k) => (
          <Node
            key={m}
            x={8 + k * 118}
            y={150}
            w={108}
            h={50}
            lines={[m]}
            size={12.5}
            delay={260 + k * 70}
          />
        ))}
        <Node x={114} y={268} w={132} h={58} lines={["Ensemble"]} kind="hl" size={15} delay={640} />
        <Node x={96} y={384} w={168} h={54} lines={["84 disease classes"]} size={14} delay={860} />
        <g className={styles.fade} style={at(980)}>
          {CAPTION.map((t, i) => (
            <text
              key={t}
              x={180}
              y={474 + i * 21}
              textAnchor="middle"
              fontSize={13.5}
              className={styles.muted}
            >
              {t}
            </text>
          ))}
        </g>
      </svg>

      {play && (
        <a className={styles.badge} href={play.href} target="_blank" rel="noopener noreferrer">
          <PlayStoreIcon />
          Live on Google Play
          <span className="visually-hidden"> (opens in new tab)</span>
        </a>
      )}
    </Reveal>
  );
}
