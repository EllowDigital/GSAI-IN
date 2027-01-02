"""Writes public/assets/videos/<this folder's name>.mp4 from the filmed clips."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from presenter_video import render

SEG=[
 (1,0.33,4.75,[(0.45,1.32,"Never trained before?"),(1.82,3.06,"Don't pick a sport first."),(3.62,4.5,"Pick a goal.")]),
 (2,0.16,4.48,[(0.28,1.12,"Want discipline,"),(1.33,2.68,"and belts to work towards?"),(3.33,4.3,"Start with karate.")]),
 (3,1.02,6.85,[(1.14,2.92,"Want a full-body workout? Kickboxing."),(3.38,4.35,"Want to feel safer?"),(4.64,5.46,"Self-defence,"),(5.6,6.7,"no experience needed.")]),
 (4,0.39,6.62,[(0.51,1.32,"Still unsure?"),(1.91,3.8,"Our program finder helps you choose."),(4.28,6.44,"Ghatak Sports Academy India, Lucknow.")]),
]
render(__file__,SEG,"Find your program")
