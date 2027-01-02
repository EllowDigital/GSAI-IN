"""Writes public/assets/videos/<this folder's name>.mp4 from the filmed clips.

Clips 2 and 3 show the real admission form; form_scenes.py makes them.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from presenter_video import render

SEG=[
 (1,0.38,3.80,[(0.5,1.52,"Ready to start training?"),(1.8,3.66,"Apply online in three steps.")]),
 (2,0.49,7.10,[(0.61,2.55,"First, the student's details."),(3.07,4.75,"Then an Aadhaar number"),(5.0,6.95,"and a parent or guardian's name.")]),
 (3,0.19,5.50,[(0.31,2.82,"Add a mobile number and email."),(3.24,5.3,"Choose your program and submit.")]),
 (4,0.39,6.12,[(0.5,3.18,"We'll contact you to confirm your batch and fees."),(3.6,5.95,"Ghatak Sports Academy India, Lucknow.")]),
]
render(__file__,SEG,"Apply online")
