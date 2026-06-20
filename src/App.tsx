import { AnimatePresence, motion } from "framer-motion";
import {
  CSSProperties,
  MouseEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { handdrawnAssets } from "./assets/handdrawn/assets";
import { languageEntries } from "./data";
import type { LanguageEntry, Scene } from "./types";

type Crop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type FlightPath = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
};

const artboardWidth = 6000;
const absorbDuration = 1750;
const meltDuration = 4700;
const collectDuration = 3100;

const crops = {
  ice: { x: 1120, y: 880, width: 1720, height: 1650 },
  iceMelting: { x: 1120, y: 880, width: 1720, height: 2550 },
  puddles: { x: 220, y: 650, width: 5320, height: 3260 },
  waterIntoGlass: { x: 0, y: 0, width: 6000, height: 4169 },
  glassFull: { x: 1780, y: 520, width: 2650, height: 3500 },
  match: { x: 360, y: 2960, width: 1220, height: 830 },
  flame: { x: 1030, y: 2560, width: 700, height: 880 },
};

const buttonFrameCrop: Crop = { x: 3415, y: 520, width: 930, height: 450 };

const dropCrops: Crop[] = [
  { x: 1220, y: 2370, width: 330, height: 520 },
  { x: 1510, y: 2920, width: 330, height: 560 },
  { x: 1950, y: 2510, width: 340, height: 540 },
];

const collectingDropCrops: Crop[] = [
  { x: 1940, y: 780, width: 360, height: 520 },
  { x: 1760, y: 2220, width: 360, height: 500 },
  { x: 3570, y: 2570, width: 390, height: 520 },
  { x: 2670, y: 3380, width: 420, height: 520 },
];

function App() {
  const [scene, setScene] = useState<Scene>("selecting");
  const [selected, setSelected] = useState<LanguageEntry | null>(null);
  const [flight, setFlight] = useState<FlightPath | null>(null);
  const iceTargetRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = useMemo(
    () =>
      selected
        ? languageEntries.findIndex((entry) => entry.网络用语 === selected.网络用语)
        : -1,
    [selected],
  );

  useEffect(() => {
    if (scene !== "melting") {
      return;
    }

    const timer = window.setTimeout(() => setScene("defrosted"), meltDuration);
    return () => window.clearTimeout(timer);
  }, [scene]);

  useEffect(() => {
    if (scene !== "collecting") {
      return;
    }

    const timer = window.setTimeout(() => setScene("specimen"), collectDuration);
    return () => window.clearTimeout(timer);
  }, [scene]);

  const isSelecting = scene === "selecting";
  const showTitle =
    scene === "selecting" || scene === "absorbing" || scene === "matchReady";
  const showIce =
    scene === "selecting" ||
    scene === "absorbing" ||
    scene === "matchReady" ||
    scene === "melting";
  const showChoices = scene === "selecting" || scene === "absorbing";
  const showMatch = scene === "matchReady" || scene === "melting";

  const handleSelect = (
    entry: LanguageEntry,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    if (!isSelecting) {
      return;
    }

    const buttonRect = event.currentTarget.getBoundingClientRect();
    const iceRect = iceTargetRef.current?.getBoundingClientRect();
    const toX = iceRect
      ? iceRect.left + iceRect.width / 2
      : window.innerWidth * 0.28;
    const toY = iceRect
      ? iceRect.top + iceRect.height / 2
      : window.innerHeight * 0.48;

    setSelected(entry);
    setFlight({
      fromX: buttonRect.left + buttonRect.width / 2,
      fromY: buttonRect.top + buttonRect.height / 2,
      toX,
      toY,
    });
    setScene("absorbing");
    window.setTimeout(() => setScene("matchReady"), absorbDuration);
  };

  const handleExport = async () => {
    if (!selected) {
      return;
    }

    const blob = await renderSpecimenPng(selected);
    if (import.meta.env.DEV) {
      console.info(
        "[language-defrosting-export]",
        JSON.stringify({
          width: 1600,
          height: 2000,
          type: blob.type,
          size: blob.size,
        }),
      );
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `language-defrosting-${safeFilename(selected.网络用语)}.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className={`app-stage scene-${scene}`}>
      <img
        className="background-cover"
        src={handdrawnAssets.background}
        alt=""
        draggable={false}
      />

      <section className="visual-canvas" aria-live="polite">
        <motion.h1
          className="project-title"
          animate={{ opacity: showTitle ? 1 : 0, y: showTitle ? 0 : -18 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          语言解冻
        </motion.h1>

        <div ref={iceTargetRef} className="ice-target" aria-hidden="true" />

        <AnimatePresence>
          {showIce && (
            <IceStage key="ice-stage" scene={scene} selected={selected} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showChoices && (
            <ChoiceStage
              key="choice-stage"
              entries={languageEntries}
              selectedIndex={selectedIndex}
              disabled={!isSelecting}
              onSelect={handleSelect}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showMatch && (
            <MatchStage
              key="match-stage"
              burning={scene === "melting"}
              onStrike={() => setScene("melting")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {scene === "defrosted" && selected && (
            <DefrostedStage
              key="defrosted-stage"
              entry={selected}
              onSave={() => setScene("collecting")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {scene === "collecting" && <CollectingStage key="collecting-stage" />}
        </AnimatePresence>

        <AnimatePresence>
          {scene === "specimen" && selected && (
            <SpecimenStage
              key="specimen-stage"
              entry={selected}
              onExport={handleExport}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {flight && selected && scene === "absorbing" && (
            <FlyingWord key="flying-word" flight={flight}>
              {selected.网络用语}
            </FlyingWord>
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}

function ChoiceStage({
  entries,
  selectedIndex,
  disabled,
  onSelect,
}: {
  entries: LanguageEntry[];
  selectedIndex: number;
  disabled: boolean;
  onSelect: (
    entry: LanguageEntry,
    event: MouseEvent<HTMLButtonElement>,
  ) => void;
}) {
  return (
    <motion.div
      className="choice-grid"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 28 }}
      transition={{ duration: 0.52, ease: "easeOut" }}
    >
      {entries.slice(0, 10).map((entry, index) => (
        <motion.button
          key={entry.网络用语}
          className="choice-button"
          type="button"
          onClick={(event) => onSelect(entry, event)}
          disabled={disabled}
          animate={{
            opacity:
              selectedIndex === -1 || selectedIndex === index ? 1 : 0.16,
            y: selectedIndex === index ? -8 : 0,
          }}
          whileHover={!disabled ? { scale: 1.035, rotate: -0.7 } : undefined}
          whileTap={!disabled ? { scale: 0.96 } : undefined}
          transition={{ duration: 0.32, ease: "easeOut" }}
        >
          <CroppedImage
            className="button-frame"
            src={handdrawnAssets.buttonBorders}
            crop={buttonFrameCrop}
          />
          <span>{entry.网络用语}</span>
        </motion.button>
      ))}
    </motion.div>
  );
}

function IceStage({
  scene,
  selected,
}: {
  scene: Scene;
  selected: LanguageEntry | null;
}) {
  const melting = scene === "melting";
  const showAbsorbedWord = selected && (scene === "matchReady" || melting);

  return (
    <motion.div
      className="ice-composition"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >
      <motion.div
        className="ice-image-wrap"
        animate={{
          opacity: melting ? [1, 0.82, 0.24, 0] : 1,
          scale: melting ? [1, 0.99, 0.96, 0.92] : 1,
        }}
        transition={{
          duration: melting ? meltDuration / 1000 : 0.5,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <CroppedImage
          className="ice-crop"
          src={handdrawnAssets.ice}
          crop={crops.ice}
        />
      </motion.div>

      {melting && (
        <>
          <motion.div
            className="ice-image-wrap melting-image-wrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{
              duration: meltDuration / 1000,
              times: [0, 0.2, 0.82, 1],
              ease: "easeInOut",
            }}
          >
            <CroppedImage
              className="ice-crop melting-ice-crop"
              src={handdrawnAssets.iceMelting}
              crop={crops.iceMelting}
            />
          </motion.div>
          <DrippingDrops />
        </>
      )}

      <AnimatePresence>
        {showAbsorbedWord && (
          <motion.p
            className="ice-word"
            initial={{ opacity: 0, scale: 0.74 }}
            animate={{
              opacity: melting ? [0.9, 0.72, 0.26, 0] : 0.9,
              scale: melting ? [1, 0.98, 0.86, 0.7] : 1,
              y: melting ? [0, 16, 58, 110] : 0,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: melting ? meltDuration / 1000 : 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {selected.网络用语}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function DrippingDrops() {
  return (
    <div className="drip-stage" aria-hidden="true">
      {dropCrops.map((crop, index) => (
        <motion.div
          key={`${crop.x}-${crop.y}`}
          className={`drop-wrap drop-wrap-${index + 1}`}
          initial={{ opacity: 0, y: 0 }}
          animate={{
            opacity: [0, 1, 0.8, 0],
            y: [0, 18, 58, 110],
          }}
          transition={{
            duration: 1.45 + index * 0.25,
            delay: 0.45 + index * 0.36,
            repeat: 2,
            ease: "easeIn",
          }}
        >
          <CroppedImage
            className="drop-crop"
            src={handdrawnAssets.iceMelting}
            crop={crop}
          />
        </motion.div>
      ))}
    </div>
  );
}

function MatchStage({
  burning,
  onStrike,
}: {
  burning: boolean;
  onStrike: () => void;
}) {
  return (
    <motion.div
      className="match-combo"
      initial={{ opacity: 0, x: -18, y: 14, rotate: -3 }}
      animate={{
        opacity: 1,
        x: burning ? "19vw" : 0,
        y: burning ? "-24vh" : 0,
        rotate: burning ? -8 : -3,
      }}
      exit={{ opacity: 0 }}
      transition={{ duration: burning ? 1.45 : 0.52, ease: [0.22, 1, 0.36, 1] }}
    >
      <CroppedImage
        className="match-crop"
        src={handdrawnAssets.match}
        crop={crops.match}
      />
      <AnimatePresence>
        {burning && (
          <motion.div
            className="flame-wrap"
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{ opacity: 1, scale: [0.92, 1.04, 0.96] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, repeat: Infinity, repeatType: "mirror" }}
          >
            <CroppedImage
              className="flame-crop"
              src={handdrawnAssets.flame}
              crop={crops.flame}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {!burning && (
        <>
          <motion.p
            className="match-hint"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            点击火柴，融化冰块
          </motion.p>
          <button
            className="match-hotspot"
            type="button"
            aria-label="点燃火柴"
            onClick={onStrike}
          />
        </>
      )}
    </motion.div>
  );
}

function DefrostedStage({
  entry,
  onSave,
}: {
  entry: LanguageEntry;
  onSave: () => void;
}) {
  return (
    <motion.div
      className="defrosted-stage"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <div className="puddle-display">
        <CroppedImage
          className="puddle-crop"
          src={handdrawnAssets.puddles}
          crop={crops.puddles}
        />
        <HoverText
          className="reading-text definition-text"
          text={`释义：${entry.字面释义}`}
        />
        <HoverText
          className="reading-text poem-text"
          text={`诗/词句：${entry.对应诗句}`}
        />
      </div>
      <motion.button
        className="action-button save-button"
        type="button"
        onClick={onSave}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <CroppedImage
          className="button-frame action-frame"
          src={handdrawnAssets.buttonBorders}
          crop={buttonFrameCrop}
        />
        <span>保存</span>
      </motion.button>
    </motion.div>
  );
}

function CollectingStage() {
  return (
    <motion.div
      className="collecting-stage"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65, ease: "easeOut" }}
    >
      <motion.div
        className="water-flow-display"
        animate={{ scale: [0.99, 1.01, 1], opacity: [0.86, 1, 0.96] }}
        transition={{ duration: collectDuration / 1000, ease: "easeInOut" }}
      >
        <CroppedImage
          className="water-flow-crop"
          src={handdrawnAssets.waterIntoGlass}
          crop={crops.waterIntoGlass}
        />
        <CollectingDrops />
      </motion.div>
    </motion.div>
  );
}

function CollectingDrops() {
  return (
    <div className="collecting-drops" aria-hidden="true">
      {collectingDropCrops.map((crop, index) => (
        <motion.div
          key={`${crop.x}-${crop.y}`}
          className={`collecting-drop collecting-drop-${index + 1}`}
          initial={{ opacity: 0, y: 0 }}
          animate={{
            opacity: [0, 1, 0.82, 0],
            y: [0, 24, 86, 150],
          }}
          transition={{
            duration: 1.55 + index * 0.16,
            delay: 0.25 + index * 0.26,
            repeat: 1,
            ease: "easeIn",
          }}
        >
          <CroppedImage
            className="collecting-drop-crop"
            src={handdrawnAssets.waterIntoGlass}
            crop={crop}
          />
        </motion.div>
      ))}
    </div>
  );
}

function SpecimenStage({
  entry,
  onExport,
}: {
  entry: LanguageEntry;
  onExport: () => void;
}) {
  return (
    <motion.div
      className="specimen-stage"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="glass-display">
        <CroppedImage
          className="glass-full-crop"
          src={handdrawnAssets.glassFull}
          crop={crops.glassFull}
        />
        <HoverText className="specimen-text specimen-poem" text={entry.对应诗句} />
        <HoverText className="specimen-text specimen-definition" text={entry.字面释义} />
        <p className="specimen-text specimen-word">{entry.网络用语}</p>
      </div>
      <motion.button
        className="action-button export-button"
        type="button"
        onClick={onExport}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        transition={{ delay: 0.32, duration: 0.35, ease: "easeOut" }}
      >
        <CroppedImage
          className="button-frame action-frame"
          src={handdrawnAssets.buttonBorders}
          crop={buttonFrameCrop}
        />
        <span>导出为图片</span>
      </motion.button>
    </motion.div>
  );
}

function CroppedImage({
  src,
  crop,
  className,
}: {
  src: string;
  crop: Crop;
  className: string;
}) {
  const style = {
    aspectRatio: `${crop.width} / ${crop.height}`,
  } as CSSProperties;
  const imageStyle = {
    width: `${(artboardWidth / crop.width) * 100}%`,
    left: `${(-crop.x / crop.width) * 100}%`,
    top: `${(-crop.y / crop.height) * 100}%`,
  } as CSSProperties;

  return (
    <div className={`cropped-image ${className}`} style={style}>
      <img src={src} alt="" draggable={false} style={imageStyle} />
    </div>
  );
}

function HoverText({
  text,
  className,
}: {
  text: string;
  className: string;
}) {
  return (
    <motion.p
      className={className}
      initial="rest"
      animate="rest"
      whileHover="hover"
    >
      {Array.from(text).map((char, index) => (
        <motion.span
          key={`${char}-${index}`}
          variants={{
            rest: { x: 0, y: 0, opacity: 1 },
            hover: {
              x: ((index % 5) - 2) * 1.2,
              y: index % 2 === 0 ? -2 : 2,
              opacity: 0.86,
            },
          }}
          transition={{ duration: 0.34, ease: "easeOut" }}
        >
          {char}
        </motion.span>
      ))}
    </motion.p>
  );
}

function FlyingWord({
  flight,
  children,
}: {
  flight: FlightPath;
  children: ReactNode;
}) {
  return (
    <motion.div
      className="flying-word"
      initial={{
        x: flight.fromX,
        y: flight.fromY,
        opacity: 0,
        scale: 0.72,
      }}
      animate={{
        x: [flight.fromX, (flight.fromX + flight.toX) / 2, flight.toX],
        y: [flight.fromY, flight.toY - 90, flight.toY],
        opacity: [0, 1, 1, 0],
        scale: [0.72, 1.12, 0.68],
        filter: ["blur(0px)", "blur(0px)", "blur(3px)"],
      }}
      exit={{ opacity: 0 }}
      transition={{
        duration: 1.52,
        times: [0, 0.62, 1],
        ease: [0.22, 1, 0.36, 1],
      }}
      aria-hidden="true"
    >
      {children}
    </motion.div>
  );
}

async function renderSpecimenPng(entry: LanguageEntry) {
  const width = 1600;
  const height = 2000;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas is unavailable.");
  }

  if ("fonts" in document) {
    await document.fonts.load('64px "PingFangXingChen"');
    await document.fonts.ready;
  }

  const [background, glass] = await Promise.all([
    loadImage(handdrawnAssets.background),
    loadImage(handdrawnAssets.glassFull),
  ]);

  ctx.fillStyle = "#cddadc";
  ctx.fillRect(0, 0, width, height);
  drawImageCover(ctx, background, width, height);

  const sourceCrop = {
    x: 1780,
    y: 520,
    width: 2650,
    height: 3500,
  };
  const glassDest = {
    x: 160,
    y: 145,
    width: 1280,
    height: 1691,
  };

  ctx.drawImage(
    glass,
    sourceCrop.x,
    sourceCrop.y,
    sourceCrop.width,
    sourceCrop.height,
    glassDest.x,
    glassDest.y,
    glassDest.width,
    glassDest.height,
  );

  ctx.fillStyle = "#062b40";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = '68px "PingFangXingChen", "PingFang SC", sans-serif';
  drawCenteredWrappedText(ctx, entry.对应诗句, 810, 610, 760, 88);

  ctx.font = '60px "PingFangXingChen", "PingFang SC", sans-serif';
  drawCenteredWrappedText(ctx, entry.字面释义, 810, 980, 780, 82);

  ctx.font = '128px "PingFangXingChen", "PingFang SC", sans-serif';
  drawCenteredWrappedText(ctx, entry.网络用语, 810, 1390, 720, 136);

  return canvasToBlob(canvas);
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const x = (width - drawWidth) / 2;
  const y = (height - drawHeight) / 2;
  ctx.drawImage(image, x, y, drawWidth, drawHeight);
}

function drawCenteredWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  maxWidth: number,
  lineHeight: number,
) {
  const lines = wrapCanvasText(ctx, text, maxWidth);
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight);
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const lines: string[] = [];
  let line = "";

  Array.from(text).forEach((char) => {
    const testLine = line + char;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = char;
      return;
    }
    line = testLine;
  });

  if (line) {
    lines.push(line);
  }

  return lines;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("PNG export failed."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

function safeFilename(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_");
}

export default App;
