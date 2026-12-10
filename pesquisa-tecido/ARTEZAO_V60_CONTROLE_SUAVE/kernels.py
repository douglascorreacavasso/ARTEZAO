import warp as wp
@wp.kernel
def rotate_grip(ids:wp.array(dtype=wp.int32),roots:wp.array(dtype=wp.vec3),angle:float,q0:wp.array(dtype=wp.vec3),q1:wp.array(dtype=wp.vec3),d0:wp.array(dtype=wp.vec3),d1:wp.array(dtype=wp.vec3)):
    i=wp.tid(); j=ids[i]; r=roots[i]; c=wp.cos(angle); s=wp.sin(angle)
    p=wp.vec3(c*r[0]-s*r[1],s*r[0]+c*r[1],r[2])
    q0[j]=p; q1[j]=p; d0[j]=wp.vec3(0.0,0.0,0.0); d1[j]=wp.vec3(0.0,0.0,0.0)
