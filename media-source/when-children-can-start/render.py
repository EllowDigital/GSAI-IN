"""Writes public/assets/videos/<this folder's name>.mp4 from the filmed clips."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from presenter_video import render

SEG=[
 (1,0.57,4.63,[(0.69,2.46,"Is your child old enough to start?"),(3.31,4.4,"It depends on the sport.")]),
 (2,0.49,3.98,[(0.61,2.02,"Taekwondo starts at four."),(2.22,3.8,"Karate starts at five.")]),
 (3,0.45,4.85,[(0.56,2.38,"Kalaripayattu starts at six."),(2.99,4.6,"Boxing waits until eight.")]),
 (4,0.29,6.42,[(0.41,1.7,"Not sure they'll enjoy it?"),(2.25,3.62,"Bring them for a free trial."),(4.03,6.24,"Ghatak Sports Academy India, Lucknow.")]),
]
render(__file__,SEG,"Book a free trial")
