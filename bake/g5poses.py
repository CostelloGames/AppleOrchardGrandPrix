# Generation 5 poses: every frame a person needs, as (pose, view angle in degrees, extras)
import math
import numpy as np
from g5core import Pose

def walk(k, fem=False):
  ph = 2 * math.pi * k / 8; s_ = math.sin(ph); c_ = math.cos(ph); A = .44
  po = Pose(legL=(A * s_, .75 * max(0, -c_) + .05), legR=(-A * s_, .75 * max(0, c_) + .05),
            liftL=1.0 * max(0, -c_), liftR=1.0 * max(0, c_),
            armL=(-.42 * s_, .1, .22 + .2 * max(0, -s_)), armR=(.42 * s_, .1, .22 + .2 * max(0, s_)),
            bob=-.8 * abs(s_) + .3, twist=.06 * s_, sway=.35 * s_ * (1.6 if fem else 1), trail=1.2)
  return po
def idle(k): return Pose(bob=.25 * k, armL=(0, .1, .12), armR=(0, .1, .12), legL=(.03, .04), legR=(-.03, .04))

def phone(k, walking=True):   # phone held up at the face, left arm swinging if walking
  po = walk(k * 2) if walking else idle(0)
  po['armR'] = (.55, .25, 2.1); po['prop'] = 'phone'; po['headPitch'] = .18; return po
def paper(k, walking=True, front=False):
  po = walk(k * 2) if walking else idle(0)
  po['armL'] = (.95, .28, .65); po['armR'] = (.95, .28, .65); po['prop'] = 'paper' if front else 'paperSide'; po['headPitch'] = .15; return po
def page(k):
  po = idle(0); po['armL'] = (.95, .28, .65); po['armR'] = (1.25 + .3 * k, .45, .5 + .3 * k); po['prop'] = 'paperSide'; po['headPitch'] = .15; return po
SMK = [(.0, .05, .5), (.5, .2, 1.6), (.55, .28, 2.25), (.3, .15, 1.2)]
def smoke(k):  # held low, coming up, at the lips, breathing out
  po = idle(0); a = SMK[k]; po['armR'] = a; po['armL'] = (0, .1, .12); po['prop'] = 'cig'
  po['cigDir'] = np.array([0, .2, 1.]) if k != 2 else np.array([-.3, .1, 1.]); po['headPitch'] = -.05 if k == 3 else 0; return po
def sit(k):
  po = Pose(sitDrop=13.5, legL=(1.45, 1.5), legR=(1.35, 1.35), lean=.12, armL=(.5, .15, .4), armR=SMK[k][:2] + (max(.6, SMK[k][2]),), prop='cig', cigDir=np.array([0, .2, 1.]))
  return po
def lean(k): return Pose(lean=-.12, legL=(.18, .05), legR=(-.05, .02), armL=(-.2, .1, .3), armR=(-.15, .1, .3), headYaw=.15 * k, bob=-.3)
TALK = [((.3, .3, 1.2), (0, .1, .15)), ((.6, .4, .9), (0, .1, .15)), ((.2, .1, .3), (.45, .3, 1.1)), ((.5, .5, 1.4), (.3, .2, .9))]
def talk(k): a = TALK[k]; return Pose(armR=a[0], armL=a[1], headPitch=(-.08 if k % 2 else .04), bob=.15 * (k % 2))
DANCE = [  # arms (fwd, out, bend), legs, bob, sway, lean, roll
  ((.2, 2.6, .3), (.2, 2.6, .3), (0, 0), (0, 0), .6, 0, 0, 0),
  ((.3, 2.7, .3), (.6, .3, 1.3), (.2, .4), (0, 0), .0, -.8, 0, .12),
  ((0, 1.5, .1), (0, 1.5, .1), (0, 0), (0, 0), -.5, 0, 0, 0),
  ((.6, .3, 1.3), (.3, 2.7, .3), (0, 0), (.2, .4), .0, .8, 0, -.12),
  ((.2, 2.6, .3), (.2, 2.6, .3), (.1, .2), (.1, .2), .8, 0, -.1, 0),
  ((.9, .4, 1.4), (.9, .4, 1.4), (.3, .9), (.3, .9), -1.6, 0, .25, 0)]
def dance(k):
  a = DANCE[k]; return Pose(armL=a[0], armR=a[1], legL=a[2], legR=a[3], bob=a[4], sway=a[5], lean=a[6], roll=a[7])
GOGO = [  # hipL, hipR, hair whip, overhead L, overhead R, squat, kick, spin
  dict(armL=(.1, 1.0, 1.8), armR=(.1, .5, 1.2), sway=-1.6, roll=.16, legL=(.15, .2)),
  dict(armR=(.1, 1.0, 1.8), armL=(.1, .5, 1.2), sway=1.6, roll=-.16, legR=(.15, .2)),
  dict(armL=(.5, .6, 1.6), armR=(.5, .6, 1.6), lean=.45, headPitch=.5, bob=-.4),
  dict(armL=(.1, 3.0, .2), armR=(.2, 2.4, .5), sway=-1.0, roll=.12),
  dict(armR=(.1, 3.0, .2), armL=(.2, 2.4, .5), sway=1.0, roll=-.12),
  dict(armL=(.8, .8, .9), armR=(.8, .8, .9), bob=-5, legL=(1.0, 1.9), legR=(1.0, 1.9), lean=.2),
  dict(armL=(.2, 1.6, .2), armR=(.2, 1.6, .2), legR=(1.3, .1), liftR=8, bob=.3, lean=-.1),
  dict(armL=(.1, 1.4, .1), armR=(.1, 1.4, .1), twist=.9, bob=.4)]
def gogo(k): return Pose(**GOGO[k])
def slap(k):   # wind up, swing, follow through (side view)
  A = [(-.3, .3, 1.8), (1.0, .8, .3), (1.4, .25, .2)][k]
  return Pose(armR=A, armL=(0, .1, .2), twist=[-.35, .1, .35][k], lean=[-.05, .08, .12][k], legL=(.2, .05), legR=(-.15, .05))
def push(k): return Pose(armL=(1.35 - .2 * k, .15, .2 + .4 * (1 - k)), armR=(1.35 - .2 * k, .15, .2 + .4 * (1 - k)), lean=.22 + .1 * k, legL=(.4, .1), legR=(-.35, .05))
def point(): return Pose(armR=(1.5, .2, 0.), armL=(0, .1, .15), legL=(.1, .05), headYaw=0)
def stumble(): return Pose(lean=-.4, armL=(.9, .9, .4), armR=(1.2, .6, .3), legL=(.5, .3), legR=(-.6, .1), headPitch=-.3, bob=-1)
def floor(): return Pose(sitDrop=24, legL=(1.35, .4), legR=(1.25, .7), lean=-.35, armL=(-.7, .2, .1), armR=(-.5, .3, .3), headPitch=-.15)
def lie(k): return Pose(lying=True, armL=(.2, .35, .2), armR=(.05, .25 + .05 * k, .3), legL=(.08, .1), legR=(-.05, .2 + .1 * k), headPitch=-.1, bob=.25 * k)
def slump(k): return Pose(sitDrop=24, legL=(1.25, 1.9), legR=(1.3, 2.1), lean=.5, headPitch=.65, armL=(.9, .3, .9), armR=(.8, .2, 1.0 + .2 * k), bob=-.3 * k)
def look(k, fem=False): po = walk(k * 2, fem); po['headYaw'] = -1.25; return po    # walking side on, face turned to the camera
def laugh(k): return Pose(lean=.55 + .15 * k, armL=(.3, .3, .9), armR=(.5, .25, .4), legL=(.15, .2), legR=(-.1, .15), headPitch=-.2 - .2 * k, bob=-1.2)
def pat(k): return Pose(armR=(1.0 + .3 * k, .35, .3), armL=(0, .1, .15), lean=.08, legL=(.15, .05))
