import { useEffect, useId, useState } from "react";
import * as RadioGroup from "@radix-ui/react-radio-group";
import * as Slider from "@radix-ui/react-slider";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { contrastRatio, hexDraftInvalid, MIN_QR_CONTRAST, parseHex } from "@/lib/color";
import { loadQr, pngWidth, qrFailureMessage } from "@/lib/qr-client";

type Level = "L" | "M" | "Q" | "H";

type GenState =
  | { status: "empty" }
  | { status: "pending" }
  | { status: "ready"; version: number; modules: number; pixels: number; src: string }
  | { status: "error"; message: string };

const LEVELS: { id: Level; name: string; hint: string }[] = [
  { id: "L", name: "低", hint: "约 7% 容错，容量最大" },
  { id: "M", name: "中", hint: "约 15% 容错，日常推荐" },
  { id: "Q", name: "较高", hint: "约 25% 容错" },
  { id: "H", name: "高", hint: "约 30% 容错，更耐污损" },
];

const SAMPLES: { id: string; label: string; value: string }[] = [
  { id: "url", label: "网址", value: "https://example.com" },
  { id: "text", label: "文字", value: "你好，这是方印生成的二维码。" },
  { id: "wifi", label: "Wi-Fi", value: "WIFI:T:WPA;S:我的网络;P:secret;;" },
];

const SIZE_MIN = 128;
const SIZE_MAX = 1024;

export function QrStudio() {
  const sizeHintId = useId();
  const contentHintId = useId();
  const fgErrorId = useId();
  const bgErrorId = useId();
  const statusId = useId();

  const [content, setContent] = useState("https://example.com");
  const [fg, setFg] = useState("#141413");
  const [bg, setBg] = useState("#ffffff");
  const [fgDraft, setFgDraft] = useState("#141413");
  const [bgDraft, setBgDraft] = useState("#ffffff");
  const [size, setSize] = useState(320);
  const [sizeDraft, setSizeDraft] = useState("320");
  const [level, setLevel] = useState<Level>("M");
  const [gen, setGen] = useState<GenState>({ status: "pending" });
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const bytes = new TextEncoder().encode(content).length;
  const fgInvalid = hexDraftInvalid(fgDraft);
  const bgInvalid = hexDraftInvalid(bgDraft);
  const sizeNumber = Number(sizeDraft);
  const sizeInvalid =
    sizeDraft.trim() !== "" &&
    (!Number.isInteger(sizeNumber) || sizeNumber < SIZE_MIN || sizeNumber > SIZE_MAX);
  const lowContrast = contrastRatio(fg, bg) < MIN_QR_CONTRAST;
  const canDownload = gen.status === "ready";

  useEffect(() => {
    setDownloadNote(null);
  }, [content, fg, bg, size, level]);

  useEffect(() => {
    const value = content;
    if (value.length === 0) {
      setGen({ status: "empty" });
      return;
    }

    let cancelled = false;
    const options = {
      errorCorrectionLevel: level,
      margin: 4,
      width: size,
      color: { dark: fg, light: bg },
    };

    void (async () => {
      try {
        const qr = await loadQr();
        const symbol = qr.create(value, { errorCorrectionLevel: level });
        const src = await qr.toDataURL(value, options);
        if (cancelled) return;
        setGen({
          status: "ready",
          version: symbol.version,
          modules: symbol.modules.size,
          pixels: pngWidth(src),
          src,
        });
      } catch (error) {
        if (cancelled) return;
        setGen({ status: "error", message: qrFailureMessage(error) });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [content, fg, bg, size, level]);

  const baseStatus =
    gen.status === "empty"
      ? "输入内容后，二维码会立刻出现。"
      : gen.status === "pending"
        ? "正在生成二维码。"
        : gen.status === "error"
          ? gen.message
          : lowContrast
            ? "已更新。前景色和背景色太接近，扫码可能失败。"
            : "已更新，可以下载 PNG。";

  const statusText = downloadNote ?? baseStatus;

  function applySize(next: number) {
    const clamped = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(next)));
    setSize(clamped);
    setSizeDraft(String(clamped));
  }

  function downloadPng() {
    if (gen.status !== "ready") return;
    const link = document.createElement("a");
    link.href = gen.src;
    link.download = "方印.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setDownloadNote("PNG 已开始下载。");
    window.setTimeout(() => {
      setDownloadNote((current) => (current === "PNG 已开始下载。" ? null : current));
    }, 2000);
  }

  return (
    <div className="studio">
      <div className="area-intro flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-3xl">方印</h1>
          <p className="max-w-prose text-pretty text-muted">
            输入网址或文字，预览会立刻更新。调好颜色、尺寸和纠错等级后，下载 PNG。生成在本地完成，内容不会上传。
          </p>
        </header>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="qr-content">内容</Label>
            <span className="text-sm text-muted tabular-nums" aria-hidden="true">
              {bytes} 字节
            </span>
          </div>
          <textarea
            id="qr-content"
            className="field w-full"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="https:// 或任意文字"
            aria-invalid={gen.status === "error"}
            aria-describedby={
              gen.status === "error" ? `${contentHintId} ${statusId}` : contentHintId
            }
          />
          <p id={contentHintId} className="text-sm text-muted">
            网址、文字或其他字符串。留空则不生成。
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="qr-samples">
            <span id="qr-samples" className="sr-only">
              填入示例
            </span>
            {SAMPLES.map((sample) => (
              <Button
                key={sample.id}
                variant="secondary"
                onClick={() => setContent(sample.value)}
                aria-label={`填入${sample.label}示例`}
              >
                {sample.label}
              </Button>
            ))}
            <Button variant="secondary" onClick={() => setContent("")} disabled={content.length === 0}>
              清空
            </Button>
          </div>
        </div>
      </div>

      <section className="panel area-preview flex flex-col gap-4 p-4" aria-labelledby="qr-preview-title">
        <h2 id="qr-preview-title" className="text-lg">
          预览
        </h2>
        <div className="qr-well" style={{ backgroundColor: bg }}>
          {gen.status === "ready" ? (
            <img
              id="qr-preview"
              src={gen.src}
              alt="二维码预览"
              width={gen.pixels}
              height={gen.pixels}
              className="block h-auto max-w-full"
            />
          ) : null}
        </div>
        <p className="text-sm text-muted tabular-nums" aria-hidden="true">
          {gen.status === "ready"
            ? `${bytes} 字节 · 版本 ${gen.version} · ${gen.modules}×${gen.modules} · 纠错 ${level} · ${gen.pixels} px`
            : content.length === 0
              ? "等待输入"
              : `${bytes} 字节 · 纠错 ${level}`}
        </p>
        <p
          id={statusId}
          role="status"
          aria-live="polite"
          className={
            gen.status === "error"
              ? "text-sm text-danger"
              : lowContrast && gen.status === "ready" && !downloadNote
                ? "rounded-sm bg-warn-bg px-3 py-2 text-sm text-warn"
                : "text-sm text-muted"
          }
        >
          {statusText}
        </p>
        <Button className="w-full" onClick={downloadPng} disabled={!canDownload}>
          <Download aria-hidden="true" />
          {downloadNote ? "已开始下载" : "下载 PNG"}
        </Button>
      </section>

      <div className="area-options flex flex-col gap-6">
        <h2 className="text-lg">样式</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <ColorField
            label="前景色"
            pickerId="qr-fg"
            hexId="qr-fg-hex"
            errorId={fgErrorId}
            value={fg}
            draft={fgDraft}
            invalid={fgInvalid}
            onPick={(next) => {
              setFg(next);
              setFgDraft(next);
            }}
            onDraft={setFgDraft}
            onCommit={(next) => {
              setFg(next);
              setFgDraft(next);
            }}
            onRevert={() => setFgDraft(fg)}
          />
          <ColorField
            label="背景色"
            pickerId="qr-bg"
            hexId="qr-bg-hex"
            errorId={bgErrorId}
            value={bg}
            draft={bgDraft}
            invalid={bgInvalid}
            onPick={(next) => {
              setBg(next);
              setBgDraft(next);
            }}
            onDraft={setBgDraft}
            onCommit={(next) => {
              setBg(next);
              setBgDraft(next);
            }}
            onRevert={() => setBgDraft(bg)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label id="qr-size-label" htmlFor="qr-size">
              尺寸
            </Label>
            <span className="text-sm text-muted tabular-nums">{size} px</span>
          </div>
          <div className="flex items-center gap-3">
            <Slider.Root
              className="slider min-w-0 flex-1"
              min={SIZE_MIN}
              max={SIZE_MAX}
              step={1}
              value={[size]}
              onValueChange={(value) => {
                const next = value[0];
                if (next !== undefined) applySize(next);
              }}
            >
              <Slider.Track className="slider-track">
                <Slider.Range className="slider-range" />
              </Slider.Track>
              <Slider.Thumb
                className="slider-thumb"
                aria-labelledby="qr-size-label"
                aria-describedby={sizeHintId}
                aria-valuetext={`${size} 像素`}
              />
            </Slider.Root>
            <input
              id="qr-size"
              className="field w-24 shrink-0 tabular-nums"
              type="number"
              inputMode="numeric"
              min={SIZE_MIN}
              max={SIZE_MAX}
              step={1}
              value={sizeDraft}
              aria-invalid={sizeInvalid}
              aria-describedby={sizeHintId}
              onChange={(event) => {
                const next = event.target.value;
                setSizeDraft(next);
                const parsed = Number(next);
                if (Number.isInteger(parsed) && parsed >= SIZE_MIN && parsed <= SIZE_MAX) {
                  setSize(parsed);
                }
              }}
              onBlur={() => {
                if (!Number.isInteger(sizeNumber)) {
                  setSizeDraft(String(size));
                  return;
                }
                applySize(sizeNumber);
              }}
            />
          </div>
          <p id={sizeHintId} className="text-sm text-muted">
            {sizeInvalid
              ? `请输入 ${SIZE_MIN} 到 ${SIZE_MAX} 之间的整数。`
              : `导出 PNG 的边长，${SIZE_MIN}–${SIZE_MAX} 像素，含四周静区。`}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend id="qr-level-label" className="text-sm font-medium">
            纠错等级
          </legend>
          <RadioGroup.Root
            className="grid grid-cols-2 gap-2"
            value={level}
            onValueChange={(value) => setLevel(value as Level)}
            aria-labelledby="qr-level-label"
          >
            {LEVELS.map((item) => (
              <RadioGroup.Item key={item.id} value={item.id} className="ec-item">
                <span className="ec-dot" aria-hidden="true">
                  <RadioGroup.Indicator className="size-2 rounded-full bg-fg" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">
                    {item.id} · {item.name}
                  </span>
                  <span className="text-sm text-muted">{item.hint}</span>
                </span>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        </fieldset>
      </div>
    </div>
  );
}

function ColorField({
  label,
  pickerId,
  hexId,
  errorId,
  value,
  draft,
  invalid,
  onPick,
  onDraft,
  onCommit,
  onRevert,
}: {
  label: string;
  pickerId: string;
  hexId: string;
  errorId: string;
  value: string;
  draft: string;
  invalid: boolean;
  onPick: (next: string) => void;
  onDraft: (next: string) => void;
  onCommit: (next: string) => void;
  onRevert: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={pickerId}>{label}</Label>
      <div className="flex gap-2">
        <input
          id={pickerId}
          className="color-well"
          type="color"
          value={value}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(event) => onPick(event.target.value.toLowerCase())}
        />
        <div className="min-w-0 flex-1">
          <Label htmlFor={hexId} className="sr-only">
            {label}十六进制色值
          </Label>
          <input
            id={hexId}
            className="field w-full font-mono"
            value={draft}
            inputMode="text"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={7}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => {
              const next = event.target.value;
              onDraft(next);
              const parsed = parseHex(next);
              if (parsed) onCommit(parsed);
            }}
            onBlur={() => {
              const parsed = parseHex(draft);
              if (parsed) onCommit(parsed);
              else onRevert();
            }}
          />
        </div>
      </div>
      {invalid ? (
        <p id={errorId} className="text-sm text-danger">
          请输入 3 位或 6 位十六进制色值，例如 #141413。
        </p>
      ) : null}
    </div>
  );
}
