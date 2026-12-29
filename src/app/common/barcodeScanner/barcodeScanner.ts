import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { Barcode } from "@primeicons/angular/barcode";
import { ButtonModule } from "primeng/button";
import { DialogModule } from "primeng/dialog";
import { TooltipModule } from "primeng/tooltip";

export type PublicationCode = { isbn: string } | { issn: string };

export async function scanQuery(code: PublicationCode) {
  if ("issn" in code) return code;
  try {
    const { formatIsbn } = await import("./formatIsbn");
    return { search: formatIsbn(code.isbn) };
  } catch {
    // A missing lazy chunk must not silently discard a successful scan.
    return { search: code.isbn };
  }
}

export function publicationCode(raw: string): PublicationCode | null {
  if (!/^97[789]\d{10}$/.test(raw)) return null;
  const sum = [...raw].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  if (sum % 10) return null;
  if (!raw.startsWith("977")) return { isbn: raw };
  const digits = raw.slice(3, 10);
  const check =
    (11 - ([...digits].reduce((n, d, i) => n + Number(d) * (8 - i), 0) % 11)) %
    11;
  return { issn: digits + (check === 10 ? "X" : check) };
}

@Component({
  selector: "barcode-scanner",
  imports: [Barcode, DialogModule, TooltipModule, ButtonModule],
  templateUrl: "./barcodeScanner.html",
  styleUrl: "./barcodeScanner.scss",
})
export class BarcodeScanner implements OnDestroy {
  readonly scanned = output<PublicationCode>();
  readonly visible = signal(false);
  readonly message = signal("");
  readonly video = viewChild<ElementRef<HTMLVideoElement>>("preview");
  private stream?: MediaStream;
  private controls?: { stop: () => void };
  private generation = 0;

  async start() {
    const id = ++this.generation;
    this.message.set(
      "Kamerazugriff erlauben und den Barcode waagerecht ins Bild halten.",
    );
    if (!navigator.mediaDevices?.getUserMedia) {
      this.message.set(
        "Kamera nicht verfügbar. Öffne die App über HTTPS oder gib die Nummer manuell ein.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      if (id !== this.generation) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
        await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
      if (id !== this.generation) return;
      const reader = new BrowserMultiFormatReader(
        new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]]]),
      );
      this.message.set(
        "Den ISBN- oder ISSN-Barcode waagerecht ins Bild halten.",
      );
      const controls = await reader.decodeFromStream(
        stream,
        this.video()!.nativeElement,
        (result) => {
          if (!result || id !== this.generation) return;
          const code = publicationCode(result.getText());
          if (!code) {
            this.message.set(
              "Kein Buch- oder Zeitschriftenbarcode. Bitte erneut scannen.",
            );
            return;
          }
          this.close();
          this.scanned.emit(code);
        },
      );
      if (id !== this.generation) controls.stop();
      else this.controls = controls;
    } catch (error) {
      if (id !== this.generation) return;
      this.release();
      this.message.set(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Kamerazugriff verweigert. Erlaube den Zugriff in den Einstellungen."
          : "Kamera konnte nicht gestartet werden. Bitte gib die Nummer manuell ein.",
      );
    }
  }
  private release() {
    ++this.generation;
    this.controls?.stop();
    this.controls = undefined;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
  }
  close() {
    this.release();
    this.visible.set(false);
  }
  @HostListener("document:visibilitychange")
  onVisibility() {
    if (document.hidden) this.close();
  }
  ngOnDestroy() {
    this.release();
  }
}
