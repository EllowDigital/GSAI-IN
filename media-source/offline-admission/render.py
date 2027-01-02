"""Generate the branded, blank, print-friendly A4 admission form.

Run from any directory: python3 media-source/offline-admission/render.py
Contact details, the academy logo and programme names come from the website.
"""
from pathlib import Path
import re

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[2]
identity = (ROOT / 'src/seo/identity.ts').read_text()


def value(name):
    return re.search(rf"export const {name}\s*=\s*'([^']+)'", identity).group(1)


BRAND, PHONE, STREET = value('BRAND'), value('PHONE'), value('STREET')
programs = re.findall(
    r"    title: '([^']+)'", (ROOT / 'src/constants/programsData.ts').read_text()
)
OUT = ROOT / 'public/downloads/ghatak-sports-academy-admission-form.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)

c = canvas.Canvas(str(OUT), pagesize=A4)
c.setTitle(BRAND + ' - Offline admission form')
c.setAuthor(BRAND)
c.setSubject('Two-page A4 offline admission application')
c.setKeywords('GSAI, admission, application, A4, Lucknow')

W, H = A4
L, R = 36, W - 36
INK = HexColor('#20252B')
MUTED = HexColor('#596169')
LINE = HexColor('#B8BEC4')
EMBER = HexColor('#C94A24')
SOFT = HexColor('#F2F4F5')
PALE = HexColor('#FAF7F4')
WHITE = HexColor('#FFFFFF')
LOGO = ImageReader(str(ROOT / 'public/assets/images/logo.webp'))


def text(x, y, value, size=9, bold=False, color=INK):
    c.setFillColor(color)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    c.drawString(x, y, value)


def centred(x, y, value, size=9, bold=False, color=INK):
    c.setFillColor(color)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    c.drawCentredString(x, y, value)


def line(x, y, end, color=LINE, width=0.7):
    c.setStrokeColor(color)
    c.setLineWidth(width)
    c.line(x, y, end, y)


def field(x, y, label, width, line_drop=25):
    """Draw a compact label and a generous handwriting line."""
    text(x, y, label.upper(), 7.4, True, MUTED)
    line(x, y - line_drop, x + width)


def checks(x, y, labels, gap, size=9):
    for i, label in enumerate(labels):
        xx = x + i * gap
        c.setStrokeColor(MUTED)
        c.setLineWidth(0.8)
        c.rect(xx, y - 1, 10, 10, fill=0, stroke=1)
        text(xx + 15, y + 1, label, size)


def band(top, number, title):
    """A numbered section header; top is the upper edge of the band."""
    c.setFillColor(SOFT)
    c.roundRect(L, top - 26, R - L, 26, 4, fill=1, stroke=0)
    c.setFillColor(EMBER)
    c.roundRect(L, top - 26, 34, 26, 4, fill=1, stroke=0)
    c.rect(L + 28, top - 26, 6, 26, fill=1, stroke=0)
    centred(L + 17, top - 17, number, 8.5, True, WHITE)
    text(L + 44, top - 17, title.upper(), 9.4, True, INK)


def footer(page):
    line(L, 48, R, HexColor('#D5D9DC'), 0.6)
    text(L, 36, STREET + ', Lucknow, Uttar Pradesh 226028', 7, color=MUTED)
    text(
        L,
        24,
        PHONE + '  |  ghataksportsacademy.com/enroll  |  Print A4 at actual size',
        7,
        color=MUTED,
    )
    text(R - 35, 24, f'{page} / 2', 7.5, True, INK)


def header(page, title, subtitle):
    # Charcoal and ember masthead, using the same identity as the website.
    c.setFillColor(INK)
    c.rect(0, H - 116, W, 116, fill=1, stroke=0)
    c.setFillColor(EMBER)
    c.rect(0, H - 116, W, 4, fill=1, stroke=0)
    c.drawImage(LOGO, L, H - 96, width=68, height=72.5, mask='auto')
    text(L + 82, H - 48, BRAND.upper(), 17, True, WHITE)
    text(L + 82, H - 67, 'LUCKNOW  /  MARTIAL ARTS & FITNESS', 8.3, True, HexColor('#D7DCE0'))
    text(R - 91, H - 48, 'GSAI / ADM / 01', 7.2, True, HexColor('#D7DCE0'))
    text(R - 91, H - 64, 'OFFLINE FORM', 7.2, True, EMBER)

    c.setFillColor(EMBER)
    c.rect(L, H - 132, 42, 3, fill=1, stroke=0)
    text(L, H - 153, title, 22, True, INK)
    text(L, H - 172, subtitle, 8.8, color=MUTED)
    footer(page)


# PAGE 1 - student and guardian details
header(
    1,
    'ADMISSION APPLICATION',
    'Complete both pages in BLOCK CAPITALS. Hand the signed form to the academy.',
)
text(L, 653, '* Required. Provide at least one mobile number and one email address.', 8.2, color=MUTED)

# Application details and photograph sit together without crowding the form.
field(L, 630, 'Preferred centre', 190)
field(L + 214, 630, 'Application date (DD/MM/YYYY)', 164)
c.setStrokeColor(LINE)
c.setLineWidth(0.8)
c.setDash(3, 3)
c.roundRect(R - 102, 570, 102, 78, 4, fill=0, stroke=1)
c.setDash()
centred(R - 51, 618, 'RECENT PASSPORT', 7, True, MUTED)
centred(R - 51, 605, 'PHOTOGRAPH', 7, True, MUTED)
centred(R - 51, 586, '(optional)', 7.5, color=MUTED)
text(L, 580, 'Confirm centre, fees and available timings with the academy.', 8.2, color=MUTED)

band(556, '01', 'Student details')
field(L, 516, 'Full legal name *', R - L)
field(L, 460, 'Date of birth (DD/MM/YYYY)', 190)
field(L + 214, 460, 'Age (years) *', 86)
text(L + 324, 460, 'GENDER *', 7.4, True, MUTED)
checks(L + 324, 432, ['Male', 'Female', 'Other'], 65)
text(L, 404, 'AADHAAR NUMBER *  (12 DIGITS)', 7.4, True, MUTED)
for i in range(12):
    c.setStrokeColor(LINE)
    c.setLineWidth(0.7)
    c.roundRect(L + i * 24, 374, 20, 24, 2, fill=0, stroke=1)
text(L + 304, 385, 'One student per Aadhaar number.', 7.8, color=MUTED)
field(L, 344, 'Student mobile', 238)
field(L + 262, 344, 'Student email', R - L - 262)

band(302, '02', 'Parent / guardian & contact details')
field(L, 260, 'Parent / guardian name *', 330)
field(L + 354, 260, 'Relationship', R - L - 354)
field(L, 214, 'Parent / guardian mobile', 238)
field(L + 262, 214, 'Parent / guardian email', R - L - 262)
field(L, 160, 'Address', R - L)
field(L, 106, 'City / district', 238)
field(L + 262, 106, 'PIN code', R - L - 262)
text(L, 65, 'Keep this form private: it contains personal details. Submit it directly to academy staff.', 7.7, color=MUTED)
c.showPage()

# PAGE 2 - programme preferences, health and confirmation
header(
    2,
    'TRAINING & CONFIRMATION',
    'Student name: __________________________________________________________',
)
band(650, '03', 'Programme & batch preferences')
text(L, 604, 'Choose your preferred programme(s). The academy confirms suitability and availability.', 8.4)
for i in range(0, len(programs), 3):
    checks(L, 580 - (i // 3) * 24, programs[i:i + 3], 174, size=8.8)
text(L, 502, 'PREFERRED BATCH', 7.4, True, MUTED)
checks(L, 480, ['Morning', 'Evening', 'Both', 'Discuss with academy'], 122, size=8.8)
field(L, 450, 'Preferred days / academy batch name', R - L)
field(L, 396, 'Custom timing request (days, start & end time)', R - L)
text(L, 356, 'Preferences are requests, not confirmed bookings. Only the academy assigns batches.', 7.8, color=MUTED)

band(342, '04', 'Experience & health information')
field(L, 300, 'Previous training / goals (optional)', R - L)
field(L, 254, 'Health conditions / injuries the coach should know about (if any)', R - L)
text(L, 214, 'Discuss health concerns with the coach before training; seek medical advice where needed.', 7.8, color=MUTED)

band(200, '05', 'Declaration & signatures')
text(L, 158, 'I confirm the information above is correct to the best of my knowledge. I will discuss', 8.5)
text(L, 145, "any health concerns with the coach and follow the academy's training instructions.", 8.5)
text(L, 132, 'I understand this is an application; admission, fees and timing are confirmed by the academy.', 8.5)
field(L, 110, 'Student signature & date', 238)
field(L + 262, 110, 'Parent / guardian signature & date', R - L - 262)
text(L + 262, 73, 'Parent / guardian signs for students under 18.', 7.5, color=MUTED)
c.setFillColor(PALE)
c.roundRect(L, 53, R - L, 15, 3, fill=1, stroke=0)
text(L + 8, 58, 'OFFICE USE', 7, True, EMBER)
text(L + 70, 58, 'ID: ______________   Received: ____________   By: _____________________', 7.4, color=INK)
c.showPage()
c.save()
print(OUT)
