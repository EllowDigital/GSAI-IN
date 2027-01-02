"""Generate the blank, print-friendly A4 admission form. Requires reportlab.
Run from any directory: python3 media-source/offline-admission/render.py
Contact and programme names are read from the website's source of truth.
"""
from pathlib import Path
import re
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, Color

ROOT = Path(__file__).resolve().parents[2]
identity = (ROOT / 'src/seo/identity.ts').read_text()
def value(name):
    return re.search(rf"export const {name}\s*=\s*'([^']+)'", identity).group(1)
BRAND, PHONE, STREET = value('BRAND'), value('PHONE'), value('STREET')
programs = re.findall(r"    title: '([^']+)'", (ROOT / 'src/constants/programsData.ts').read_text())
OUT = ROOT / 'public/downloads/ghatak-sports-academy-admission-form.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
c = canvas.Canvas(str(OUT), pagesize=A4)
c.setTitle(BRAND + ' - Offline admission form')
c.setAuthor(BRAND)
W, H = A4
L, R = 36, W - 36
INK, MUTED, LINE, EMBER = [HexColor(x) for x in ('#20252B', '#555B62', '#A9ADB1', '#C44620')]

def text(x, y, s, size=9, bold=False, color=INK):
    c.setFillColor(color)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    c.drawString(x, y, s)

def line(x, y, end):
    c.setStrokeColor(LINE); c.setLineWidth(.6); c.line(x, y, end, y)

def field(x, y, label, width):
    text(x, y, label.upper(), 8, True, MUTED)
    line(x, y-25, x+width)

def checks(x, y, labels, gap):
    for i, label in enumerate(labels):
        xx = x+i*gap
        c.setStrokeColor(MUTED); c.setLineWidth(.7); c.rect(xx, y-1, 9, 9)
        text(xx+14, y, label, 9)

def band(y, title):
    c.setFillColor(HexColor('#F1F2F3')); c.rect(L, y-7, R-L, 22, fill=1, stroke=0)
    c.setFillColor(EMBER); c.rect(L, y-7, 3, 22, fill=1, stroke=0)
    text(L+11, y, title.upper(), 10, True)

def header(page, title, subtitle):
    text(L, H-49, BRAND.upper(), 19, True)
    text(L, H-67, 'LUCKNOW  /  MARTIAL ARTS & FITNESS', 9, True, MUTED)
    c.setStrokeColor(EMBER); c.setLineWidth(2); c.line(L, H-80, R, H-80)
    text(L, H-108, title, 21, True)
    text(L, H-127, subtitle, 9, color=MUTED)
    line(L, 64, R)
    text(L, 52, STREET + ', Lucknow, Uttar Pradesh 226028', 7.5, color=MUTED)
    text(L, 39, PHONE + '  |  ghataksportsacademy.com/enroll', 8, color=MUTED)
    text(L, 26, 'GSAI / ADM / 01  -  Offline application  |  Print A4 at actual size', 8, color=MUTED)
    text(R-46, 26, f'{page} of 2', 8, True)

header(1, 'ADMISSION APPLICATION', 'Complete both pages in BLOCK CAPITALS. Hand the signed form to the academy.')
text(L, 688, '* Required. Provide at least one mobile number and one email address.', 9, color=MUTED)
field(L, 661, 'Preferred centre', 191)
field(L+211, 661, 'Application date (DD/MM/YYYY)', 160)
c.setStrokeColor(LINE); c.rect(R-99, 593, 99, 76)
text(R-89, 641, 'Recent passport', 8, color=MUTED)
text(R-89, 628, 'photograph', 8, color=MUTED)
text(R-89, 610, '(optional)', 8, color=MUTED)
text(L, 610, 'Confirm centre, fees and available timings with the academy.', 8.5, color=MUTED)
band(567, '01  Student details')
field(L, 540, 'Full legal name *', R-L)
field(L, 489, 'Date of birth (DD/MM/YYYY)', 190)
field(L+210, 489, 'Age (years) *', 95)
text(L+324, 489, 'GENDER *', 8, True, MUTED)
checks(L+324, 465, ['Male', 'Female', 'Other'], 64)
text(L, 440, 'AADHAAR NUMBER *  (12 DIGITS)', 8, True, MUTED)
for i in range(12):
    c.setStrokeColor(LINE); c.rect(L+i*24, 410, 20, 23)
text(L+304, 420, 'One student per Aadhaar number.', 8, color=MUTED)
field(L, 387, 'Student mobile', 240)
field(L+260, 387, 'Student email', R-L-260)
band(334, '02  Parent / guardian & contact details')
field(L, 306, 'Parent / guardian name *', 335)
field(L+355, 306, 'Relationship', R-L-355)
field(L, 254, 'Parent / guardian mobile', 240)
field(L+260, 254, 'Parent / guardian email', R-L-260)
field(L, 203, 'Address', R-L)
field(L, 155, 'City / district', 240)
field(L+260, 155, 'PIN code', R-L-260)
text(L, 92, 'Keep this form private: it contains personal details. Submit it directly to academy staff.', 8, color=MUTED)
c.showPage()
header(2, 'TRAINING & CONFIRMATION', 'Student name: __________________________________________________________')
band(678, '03  Programme & batch preferences')
text(L, 651, 'Choose your preferred programme(s). The academy confirms suitability and availability.', 9)
for i in range(0, len(programs), 3):
    checks(L, 627-(i//3)*23, programs[i:i+3], 174)
text(L, 547, 'PREFERRED BATCH', 8, True, MUTED)
checks(L, 525, ['Morning', 'Evening', 'Both', 'Discuss with academy'], 117)
field(L, 498, 'Preferred days / academy batch name', R-L)
field(L, 447, 'Custom timing request (days, start & end time)', R-L)
text(L, 404, 'Preferences are requests, not confirmed bookings. Only the academy assigns batches.', 8, color=MUTED)
band(372, '04  Experience & health information')
field(L, 345, 'Previous training / goals (optional)', R-L)
field(L, 294, 'Health conditions / injuries the coach should know about (if any)', R-L)
text(L, 251, 'Discuss health concerns with the coach before training; seek medical advice where needed.', 8, color=MUTED)
band(221, '05  Declaration & signatures')
text(L, 194, 'I confirm the information above is correct to the best of my knowledge. I will discuss', 9)
text(L, 181, 'any health concerns with the coach and follow the academy\'s training instructions.', 9)
text(L, 168, 'I understand this is an application; admission, fees and timing are confirmed by the academy.', 9)
field(L, 145, 'Student signature & date', 240)
field(L+260, 145, 'Parent / guardian signature & date', R-L-260)
text(L+260, 108, 'Parent / guardian signs for students under 18.', 8, color=MUTED)
# Office strip kept separate from signatures.
text(L, 86, 'OFFICE USE:', 8, True)
text(L+61, 86, 'ID: ______________  Received: ____________  By: _____________________', 8)
c.showPage()
c.save()
print(OUT)
