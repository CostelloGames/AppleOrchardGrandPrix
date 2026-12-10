# the frame list: civilians (111 frames) and the family without cloaks (66, same layout as the cloaked family)
import numpy as np
import g5poses as P
def cast_frames(S):
  fem = S.get('fem', False); F = []
  for v in range(5):
    F.append((P.idle(0), v * 45, {})); F += [(P.walk(k, fem), v * 45, {}) for k in range(8)]
  F += [(P.phone(k), 90, dict(glow=True)) for k in range(4)]            # 45-48 phone, side
  F += [(P.phone(k), 0, dict(glow=True)) for k in range(4)]             # 49-52 phone, front
  F += [(P.paper(k), 90, {}) for k in range(4)]                         # 53-56 paper, side
  F += [(P.page(k), 90, {}) for k in range(2)]                          # 57-58 page turn
  F += [(P.paper(k, front=True), 0, {}) for k in range(4)]              # 59-62 paper, front
  F += [(P.smoke(k), 90, dict(ember=(1, 0, k == 2))) for k in range(4)] # 63-66 smoking
  F += [(P.sit(k), 90, dict(ember=(1, 0, k == 2))) for k in range(4)]   # 67-70 sitting, smoking
  F += [(P.lean(k), 90, {}) for k in range(2)]                          # 71-72 leaning
  F += [(P.talk(k), 90, {}) for k in range(4)]                          # 73-76 talking
  F += [(P.dance(k), 0, {}) for k in range(6)]                          # 77-82 dancing
  F += [(P.slap(k), 90, {}) for k in range(3)]                          # 83-85 slap
  F += [(P.push(k), 90, {}) for k in range(2)]                          # 86-87 push
  F += [(P.point(), 90, {}), (P.stumble(), 90, {}), (P.floor(), 90, {})] # 88 point, 89 stumble, 90 on the floor
  F += [(P.lie(k), 90, {}) for k in range(2)]                           # 91-92 lying (asleep)
  F += [(P.slump(k), 90, {}) for k in range(2)]                         # 93-94 slumped
  F += [(P.look(k, fem), 90, {}) for k in range(4)]                     # 95-98 walking, looking at you
  F += [(P.laugh(k), 90, {}) for k in range(2)]                         # 99-100 laughing
  F += [(P.pat(k), 90, {}) for k in range(2)]                           # 101-102 shoulder pat
  F += [(P.gogo(k), 0, {}) for k in range(8)]                           # 103-110 go-go
  return F
def fam_frames(S):
  fem = S.get('fem', False); F = []
  for v in range(5):
    F += [(P.idle(k), v * 45, {}) for k in range(2)]; F += [(P.walk(k, fem), v * 45, {}) for k in range(8)]
  F += [(P.dance(k), 0, {}) for k in range(6)] + [(P.gogo(0), 0, {}), (P.gogo(1), 0, {})]
  F += [(P.smoke(k), 20, dict(ember=(1, 0, k == 2))) for k in (0, 1, 1, 2, 2, 3, 3, 0)]
  return F
