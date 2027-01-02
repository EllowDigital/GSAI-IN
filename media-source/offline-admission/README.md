# Offline admission form

The branded blank two-page A4 PDF uses the academy logo and Charcoal & Ember styling. It is served locally from
`public/downloads/ghatak-sports-academy-admission-form.pdf`.
It contains no student data and needs no external file service.

To regenerate after changing academy details or programme names:

```sh
python3 -m pip install reportlab
python3 media-source/offline-admission/render.py
```

The script reads the academy identity and programme catalog from the website.
The reference academy's affiliations, fines, medical-certificate requirement
and liability waiver have not been copied. Fees and batches are confirmed
by academy staff, not promised by this application.

The photograph box is exactly 35 x 45 mm (413 x 531 pixels at 300 DPI). At least one mobile number is requested; student and parent/guardian email addresses are optional.

The office-use area leaves the admission number blank for academy staff and includes a blank comments line.
