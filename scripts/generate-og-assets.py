"""Generate editorial apothecary-chic Open Graph card and Apple touch icon for Formule Claire."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SERIF_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SERIF_REG = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
SANS_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
SANS_REG = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"

BG = "#F7F4EE"
CARD = "#FDFBF7"
INK = "#1C1F1D"
MUTED = "#565D58"
SAGE = "#2F4A3C"
SAGE_SOFT = "#E3EAE5"
FRAME = "#C9D3CC"
LINE = "#E2DCD2"


def generate_og_card() -> Path:
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(img)

    # Outer delicate frame and subtle inner apothecary card
    draw.rounded_rectangle([24, 24, w - 24, h - 24], radius=28, fill=CARD, outline=FRAME, width=3)
    draw.rounded_rectangle([40, 40, w - 40, h - 40], radius=20, outline=LINE, width=2)

    # Subtle decorative top dots / apothecary accents
    draw.ellipse([72, 72, 82, 82], fill=SAGE_SOFT)
    draw.ellipse([w - 82, 72, w - 72, 82], fill=SAGE_SOFT)

    # Centered sage circular seal with serif FC
    cx = w // 2
    cy = 126
    r = 42
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SAGE)
    draw.ellipse([cx - r + 5, cy - r + 5, cx + r - 5, cy + r - 5], outline="#E3EAE5", width=2)

    f_seal = ImageFont.truetype(SERIF_BOLD, 34)
    draw.text((cx, cy + 1), "FC", fill=CARD, font=f_seal, anchor="mm")

    # Uppercase kicker
    f_kicker = ImageFont.truetype(SANS_BOLD, 17)
    draw.text((cx, 200), "FORMULE CLAIRE  ·  APOTHICAIRE SKINCARE", fill=SAGE, font=f_kicker, anchor="mm")

    # Large serif headline (2 centered lines)
    f_title = ImageFont.truetype(SERIF_BOLD, 60)
    draw.text((cx, 276), "Mélangez vos actifs sans", fill=INK, font=f_title, anchor="mm")
    draw.text((cx, 346), "fragiliser votre peau.", fill=INK, font=f_title, anchor="mm")

    # Subtitle
    f_sub = ImageFont.truetype(SANS_REG, 24)
    draw.text(
        (cx, 412),
        "Vérificateur de compatibilité  ·  Score barrière cutanée  ·  Dupes au 10 ml",
        fill=MUTED,
        font=f_sub,
        anchor="mm",
    )

    # Three rounded pill tags
    pills = ["24 actifs & Biotech 2027", "36 produits viraux", "20 dupes vérifiés"]
    f_pill = ImageFont.truetype(SANS_BOLD, 18)
    pill_pad_x = 24
    pill_h = 44
    gap = 18
    widths = []
    for label in pills:
        bbox = draw.textbbox((0, 0), label, font=f_pill)
        widths.append((bbox[2] - bbox[0]) + pill_pad_x * 2)
    total_w = sum(widths) + gap * (len(pills) - 1)
    px = (w - total_w) // 2
    py = 462
    for label, pw in zip(pills, widths):
        draw.rounded_rectangle([px, py, px + pw, py + pill_h], radius=22, fill=SAGE_SOFT, outline=FRAME, width=2)
        draw.text((px + pw // 2, py + pill_h // 2 + 1), label, fill=SAGE, font=f_pill, anchor="mm")
        px += pw + gap

    # Footer domain
    f_domain = ImageFont.truetype(SERIF_BOLD, 24)
    draw.text((cx, 556), "formuleclaire.cloud.run", fill=SAGE, font=f_domain, anchor="mm")

    out_path = OUT_DIR / "og-card.png"
    img.save(out_path, "PNG", optimize=True)
    return out_path


def generate_apple_touch_icon() -> Path:
    size = 180
    img = Image.new("RGB", (size, size), SAGE)
    draw = ImageDraw.Draw(img)

    # Warm cream inner ring
    margin = 18
    draw.ellipse([margin, margin, size - margin, size - margin], outline=CARD, width=4)

    # Crisp centered serif FC monogram
    f_mono = ImageFont.truetype(SERIF_BOLD, 66)
    draw.text((size // 2, size // 2 + 2), "FC", fill=CARD, font=f_mono, anchor="mm")

    out_path = OUT_DIR / "apple-touch-icon.png"
    img.save(out_path, "PNG", optimize=True)
    return out_path


if __name__ == "__main__":
    og = generate_og_card()
    icon = generate_apple_touch_icon()
    print(f"Generated {og} ({og.stat().st_size} bytes)")
    print(f"Generated {icon} ({icon.stat().st_size} bytes)")
