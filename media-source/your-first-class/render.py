"""Writes public/assets/videos/<this folder's name>.mp4 from the filmed clips."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from presenter_video import render

SEG=[
 (1,0.834,6.53,[(0.834,1.72,"Your first class?"),(2.70,3.74,"You don't need a uniform."),(4.69,6.35,"A t-shirt and track pants are fine.")]),
 (2,0.41,5.25,[(0.53,1.33,"Call us first."),(1.66,2.58,"We'll book your slot,"),(3.09,5.07,"and every new student's trial is free.")]),
 (3,0.75,4.79,[(0.87,2.45,"Once you enrol, we'll guide you"),(2.45,4.61,"on your program's uniform, or gloves.")]),
 (4,0.43,4.79,[(0.55,1.51,"So come and try one."),(1.92,4.61,"Ghatak Sports Academy India, Lucknow.")]),
]
render(__file__,SEG,"Book your free trial")
