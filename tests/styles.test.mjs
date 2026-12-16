import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function relativeLuminance(hex) {
  const channels = hexToRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

test("primary CTA terracotta meets WCAG AA 4.5:1 contrast against white", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "assets", "styles.css"), "utf8");
  const match = css.match(/--cta-primary:\s*(#[0-9A-Fa-f]{6})\s*;/);
  assert.ok(match, "Expected --cta-primary hex token in assets/styles.css");

  const ratio = contrastRatio(match[1], "#FFFFFF");
  assert.ok(ratio >= 4.5, `Expected contrast >= 4.5:1 for ${match[1]}, got ${ratio.toFixed(2)}:1`);
});
