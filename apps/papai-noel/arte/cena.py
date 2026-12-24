"""Modela e renderiza o trenó e o Rabugildo (Blender como módulo: pip install bpy).
Uso: python cena.py <treno|treno-quati|quati-bravo|quati-feliz> <saida.png> [amostras] [largura]"""
import bpy, sys, math, random
from mathutils import Vector as V
qual, saida = sys.argv[1], sys.argv[2]
am = int(sys.argv[3]) if len(sys.argv) > 3 else 64
larg = int(sys.argv[4]) if len(sys.argv) > 4 else 1100
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection

def mat(cor, rug=.6, metal=0, bump=0, esc=20, brilho=0, cor2=None, sheen=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = brilho
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    if bump or cor2:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 6
        t = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(t.outputs['Object'], n.inputs['Vector'])
        if bump:
            u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .03
            nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal'])
        if cor2:
            r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
            r.color_ramp.elements[0].color = (*cor, 1); r.color_ramp.elements[1].color = (*cor2, 1)
            nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return m

VERM = mat((.3, .003, .006), .8, bump=.35, esc=45); LACA = mat((.33, .004, .008), .22, brilho=1)
OURO = mat((.95, .56, .16), .22, 1); BRANCO = mat((.86, .85, .82), .95, bump=1, esc=38); BARBA = mat((.88, .87, .85), .8, bump=1, esc=26)
PELE = mat((.72, .36, .24), .45); PRETO = mat((.012, .01, .01), .3); COURO = mat((.09, .03, .012), .45, bump=.3, esc=30)
RENA = mat((.13, .055, .022), .85, bump=.6, esc=34, cor2=(.23, .11, .05)); CLARA = mat((.5, .37, .25), .9, bump=.7, esc=34)
CHIFRE = mat((.36, .23, .13), .6, bump=.5, esc=22); SACO = mat((.16, .085, .035), .95, bump=.5, esc=60); OLHO = mat((.01, .006, .004), .05, brilho=1); NARIZ = mat((.02, .012, .01), .25)
QUATI = mat((.3, .12, .04), .9, bump=.6, esc=30, cor2=(.42, .19, .07)); ESCURO = mat((.03, .013, .008), .9, bump=.6, esc=30); CREME = mat((.72, .5, .29), .9, bump=.6, esc=30)
ROXO = mat((.13, .035, .3), .9, bump=.7, esc=50, sheen=.4); BCO_OLHO = mat((.85, .83, .78), .15, brilho=1)

def liga(o, m, pai=None):
    if o.name not in C.objects: C.objects.link(o)
    o.data.materials.clear(); o.data.materials.append(m); o.parent = pai; return o
def bola(p, r, m, esc=(1, 1, 1), pai=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=p, rotation=rot); o = bpy.context.object
    for c in list(o.users_collection): c.objects.unlink(o)
    o.scale = esc; bpy.context.collection.objects.link(o) if False else None
    for f in o.data.polygons: f.use_smooth = True
    return liga(o, m, pai)
def massa(segs, m, vox=.025, suave=6, pai=None):
    """Une cápsulas (p0,p1,r0,r1) numa malha orgânica só."""
    vs, fs = [], []
    import bmesh
    bm = bmesh.new()
    for p0, p1, r0, r1 in segs:
        p0, p1 = V(p0), V(p1); n = max(2, int((p1 - p0).length / (min(r0, r1) * .3)) + 1)
        for i in range(n):
            t = i / (n - 1); g = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r0 + (r1 - r0) * t); bmesh.ops.translate(bm, verts=g['verts'], vec=p0.lerp(p1, t))
    me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); liga(o, m, pai)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .6; s.iterations = suave
    return o
def fio(pts, r, m, pai=None, raios=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; c.resolution_u = 14; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for i, (b, p) in enumerate(zip(s.bezier_points, pts)): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = raios[i] if raios else 1
    return liga(bpy.data.objects.new('c', c), m, pai)
def placa(pts, y, esp, m, pai=None, bis=.02):
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = esp; c.bevel_depth = bis; c.bevel_resolution = 3; c.resolution_u = 16
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = True
    for b, p in zip(s.bezier_points, pts): b.co = (p[0], p[1], 0); b.handle_left_type = b.handle_right_type = 'AUTO'
    o = liga(bpy.data.objects.new('p', c), m, pai); o.rotation_euler = (math.pi / 2, 0, 0); o.location.y = y; return o
def caixa(p, d, m, fita, rot):
    e = bpy.data.objects.new('e', None); C.objects.link(e); e.location = p; e.rotation_euler = rot
    for dim, mm in [(d, m), ((d[0] * 1.02, d[1] * .16, d[2] * 1.02), fita), ((d[0] * .16, d[1] * 1.02, d[2] * 1.02), fita)]:
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = dim
        for c in list(o.users_collection): c.objects.unlink(o)
        liga(o, mm, e); w = o.modifiers.new('b', 'BEVEL'); w.width = .02; w.segments = 3
    for s in (-1, 1): bola((s * .07, 0, d[2] / 2 + .05), .07, fita, (1.2, .5, .7), e, (0, s * .5, 0))
def pelo(o, n, comp, m2=None, raio=.004):
    """Pelo curto por partículas; se a versão do Blender não tiver, fica só o relevo."""
    try:
        for md in list(o.modifiers):
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
        o.modifiers.new('pelo', 'PARTICLE_SYSTEM'); p = o.particle_systems[-1].settings
        p.type = 'HAIR'; p.count = n; p.hair_length = comp; p.child_type = 'INTERPOLATED'; p.rendered_child_count = 12; p.child_percent = 2
        p.root_radius = raio; p.tip_radius = raio * .25; p.radius_scale = 1; p.roughness_2 = .02; p.clump_factor = .3; p.brownian_factor = comp * .25; p.material = 1
    except Exception as e: print('sem pelo:', e)

def rena(x, y, fase):
    e = bpy.data.objects.new('rena', None); C.objects.link(e); e.location = (x, y, .1 * fase); e.rotation_euler = (0, -.06 - .05 * fase, 0)
    corpo = [((-.62, 0, 1.12), (0, 0, 1.08), .27, .3), ((0, 0, 1.08), (.5, 0, 1.17), .3, .29)]
    k = .12 * fase
    for s in (-1, 1):
        a = .16 if s > 0 else -.1; y0 = s * .13
        corpo += [((.5, y0, 1.02), (.86 + a, y0, .82 + k), .14, .07), ((.86 + a, y0, .82 + k), (.86 + a * 2.2, y0, .46 + k), .062, .042)]
        corpo += [((-.6, y0, 1.08), (-.8 - a * .5, y0, .74), .2, .085), ((-.8 - a * .5, y0, .74), (-1.2 - a, y0, .56 - k), .07, .042)]
        bola((.86 + a * 2.2 + .02, y0, .4 + k), .058, PRETO, (1.2, 1, 1), e); bola((-1.26 - a, y0, .53 - k), .058, PRETO, (1.3, 1, 1), e)
    pelo(massa(corpo, RENA, .03, 5, e), 7000, .016)
    pelo(massa([((.5, 0, 1.2), (.78, 0, 1.5), .25, .19), ((.78, 0, 1.5), (.98, 0, 1.76), .18, .125), ((.55, 0, 1.0), (.7, 0, 1.28), .16, .18)], CLARA, .025, 5, e), 5000, .035)
    cab = massa([((.98, 0, 1.8), (1.1, 0, 1.77), .135, .125), ((1.1, 0, 1.77), (1.36, 0, 1.62), .115, .075)], RENA, .02, 4, e); pelo(cab, 2500, .009)
    bola((1.42, 0, 1.62), .05, NARIZ, (1, 1.15, .9), e); bola((-.92, 0, 1.24), .1, CLARA, (1.3, .7, .8), e, (0, .5, 0))
    for s in (-1, 1):
        bola((1.1, s * .108, 1.83), .027, OLHO, pai=e); bola((.9, s * .2, 1.86), .1, RENA, (.5, 1.25, .35), e, (s * .3, 0, 0))
        fio([(.98, s * .06, 1.9), (.82, s * .24, 2.12), (.78, s * .4, 2.42), (.98, s * .44, 2.72)], .032, CHIFRE, e, [1.1, 1, .8, .3])
        for a, b in [((.93, s * .12, 1.98), (1.2, s * .16, 2.16)), ((.79, s * .34, 2.3), (.58, s * .42, 2.52)), ((.82, s * .42, 2.52), (1.06, s * .5, 2.5)), ((.9, s * .43, 2.64), (.78, s * .47, 2.84))]: fio([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - .03), b], .022, CHIFRE, e, [1, .8, .3])
    for cx, cz, r, inc in [(.33, 1.13, .325, .12), (-.28, 1.09, .315, 0), (.72, 1.42, .235, .85)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.024, major_segments=64, location=(cx, 0, cz), rotation=(0, math.pi / 2 - inc, 0)); o = bpy.context.object
        for c in list(o.users_collection): c.objects.unlink(o)
        o.scale = (1, 1, 1.6); liga(o, LACA, e)
        for i in range(7): t = math.pi * (i / 6 - .5) + math.pi; bola((cx + math.sin(inc) * r * math.cos(t), r * 1.05 * math.sin(t), cz + r * 1.05 * math.cos(t) * math.cos(inc)), .036, OURO, pai=e)

def quati(pos, esc, bravo, busto=True, giro=0):
    """Rabugildo. Olha para -y; o focinho comprido e o rabo listrado são a marca dele."""
    e = bpy.data.objects.new('quati', None); C.objects.link(e); e.location = pos; e.scale = (esc,) * 3; e.rotation_euler = (0, 0, giro)
    pelo(massa([((0, .05, 0), (0, .03, .55), .4, .3), ((-.3, -.05, .42), (-.36, -.26, .12), .13, .1), ((.3, -.05, .42), (.36, -.26, .12), .13, .1)], QUATI, .03, 5, e), 9000, .035)
    pelo(massa([((0, -.17, .02), (0, -.12, .42), .3, .2)], CREME, .03, 5, e), 4500, .032)
    pelo(massa([((0, .02, 1.02), (0, -.04, .98), .36, .33), ((-.12, -.12, .9), (.12, -.12, .9), .24, .24)], QUATI, .025, 5, e), 10000, .026)
    pelo(massa([((0, -.3, .92), (0, -.66, .86), .17, .095)], CREME, .02, 4, e), 3000, .025)
    bola((0, -.77, .89), .085, NARIZ, (1.15, .8, .85), e)
    for s in (-1, 1):
        pelo(massa([((s * .15, -.27, 1.03), (s * .25, -.2, .93), .115, .11)], ESCURO, .02, 3, e), 2500, .035)
        pelo(bola((s * .29, .02, 1.3), .12, QUATI, (1, .5, 1), e), 1500, .04); bola((s * .285, -.045, 1.3), .075, CREME, (1, .35, 1), e)
        if not bravo:
            fio([(s * .075, -.44, 1.03), (s * .16, -.44, 1.1), (s * .25, -.38, 1.04)], .022, BCO_OLHO, e, [.7, 1, .7]); fio([(s * .08, -.4, 1.2), (s * .17, -.38, 1.245), (s * .26, -.33, 1.21)], .018, ESCURO, e, [.6, 1, .5]); continue
        bola((s * .16, -.355, 1.05), .066, BCO_OLHO, pai=e); bola((s * .152, -.402, 1.043 if bravo else 1.055), .034, OLHO, pai=e)
        pal = bola((s * .16, -.35, 1.05), .076, ESCURO, (1.05, 1.02, 1), e)   # pálpebra: meia esfera
        import bmesh; bm = bmesh.new(); bm.from_mesh(pal.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .018 if bravo else .0), plane_no=((-s * .5) if bravo else s * .15, 0, -1 if bravo else 1), clear_outer=True); bm.to_mesh(pal.data); bm.free()
        if bravo: fio([(s * .06, -.425, 1.1), (s * .17, -.42, 1.165), (s * .28, -.35, 1.2)], .026, ESCURO, e, [1.2, 1, .5])
    c = .035 if bravo else -.045
    fio([(-.15, -.55, .82 - c * 1.4), (0, -.745, .775 + c * .4), (.15, -.55, .82 - c * 1.4)], .02, NARIZ, e)
    bpy.ops.mesh.primitive_torus_add(major_radius=.31, minor_radius=.1, major_segments=64, location=(0, 0, .64), rotation=(.12, 0, 0)); o = bpy.context.object
    for k in list(o.users_collection): k.objects.unlink(o)
    liga(o, ROXO, e); massa([((.16, -.33, .6), (.24, -.4, .2), .1, .11)], ROXO, .025, 4, e)
    if busto:
        P = [V((.3, .3, -.1)), V((.78, .35, .1)), V((.95, .35, .6)), V((.78, .35, 1.1)), V((.86, .35, 1.4))]
        q = []; N = 44
        for i in range(N + 1):
            t = i / N * 4; k = min(3, int(t)); u = t - k; a, b, c2, d = P[max(0, k - 1)], P[k], P[k + 1], P[min(4, k + 2)]
            q.append(.5 * ((2 * b) + (c2 - a) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (3 * b - a - 3 * c2 + d) * u ** 3))
        for j in range(11): pelo(massa([(q[i], q[i + 1], .15 - .0018 * i, .15 - .0018 * i) for i in range(j * 4, j * 4 + 4)], ESCURO if j % 2 else CREME, .03, 2, e), 1500, .032)

def treno(com_quati):
    base = [(-1.25, .55), (-.6, .42), (.4, .42), (1.0, .62), (1.32, 1.05), (1.2, 1.2), (.85, 1.02), (.3, .95), (-.35, 1.12), (-.95, 1.62), (-1.42, 1.85), (-1.5, 1.4)]
    for s in (-1, 1):
        placa(base, s * .52, .03, LACA)
        fio([(1.32, s * .55, 1.05), (1.2, s * .55, 1.21), (.85, s * .55, 1.03), (.3, s * .55, .96), (-.35, s * .55, 1.13), (-.95, s * .55, 1.63), (-1.42, s * .55, 1.87), (-1.6, s * .55, 1.8), (-1.55, s * .55, 1.68)], .036, OURO)
        fio([(-1.2, s * .59, .68), (-.5, s * .59, .56), (.4, s * .59, .56), (.95, s * .59, .76)], .016, OURO)
        fio([(-1.7, s * .5, .1), (-.8, s * .5, .06), (.8, s * .5, .06), (1.5, s * .5, .22), (1.85, s * .5, .62), (1.7, s * .5, .9), (1.52, s * .5, .8)], .04, OURO)
        for cx in (-.95, -.1, .7): fio([(cx - .12, s * .5, .07), (cx, s * .5, .28), (cx + .06, s * .5, .48)], .026, OURO)
    placa([(-1.25, .56), (-.6, .44), (.4, .44), (1.0, .64), (1.28, 1.05), (.9, .8), (-.3, .8), (-.9, .85), (-1.4, 1.75), (-1.46, 1.4)], 0, .5, COURO)
    # saco e presentes
    massa([((-.95, .05, 1.15), (-.95, .05, 1.6), .46, .47), ((-.95, .05, 1.6), (-.98, 0, 2.05), .44, .15), ((-.98, 0, 2.08), (-1.06, .0, 2.24), .09, .07), ((-.98, 0, 2.08), (-.88, -.04, 2.25), .09, .07), ((-.98, 0, 2.08), (-.98, .1, 2.24), .09, .07)], SACO, .035, 8)
    fio([(-1.14, -.02, 2.05), (-.98, -.17, 2.03), (-.83, 0, 2.05), (-.98, .15, 2.06), (-1.14, .0, 2.05)], .025, OURO)
    VERDE, AZUL = mat((.01, .14, .07), .3, brilho=.6), mat((.03, .12, .33), .3, brilho=.6)
    if com_quati: quati((-1.18, -.3, 1.28), .62, False, False, .55)
    else: caixa((-1.25, -.32, 1.75), (.36, .34, .34), VERDE, OURO, (.2, .15, .3))
    caixa((-.72, -.36, 1.3), (.3, .28, .3), AZUL, BRANCO, (.1, -.2, .5))
    # Papai Noel
    x = .02
    massa([((x, 0, 1.0), (x, 0, 1.3), .44, .43), ((x, 0, 1.3), (x - .02, 0, 1.62), .42, .3), ((x + .1, -.2, .95), (x + .65, -.2, 1.0), .19, .15), ((x + .1, .2, .95), (x + .65, .2, 1.0), .19, .15)], VERM, .03, 6)
    for s in (-1, 1):
        massa([((x, s * .34, 1.6), (x + .24, s * .46, 1.3), .165, .14), ((x + .24, s * .46, 1.3), (x + .62, s * .3, 1.38), .135, .115)], VERM, .025, 5)
        pelo(massa([((x + .64, s * .29, 1.385), (x + .69, s * .27, 1.395), .125, .125)], BRANCO, .02, 3), 1500, .04)
        massa([((x + .76, s * .25, 1.41), (x + .85, s * .22, 1.42), .092, .085)], PRETO, .02, 3)
    cz = 1.98; hx = x + .06; antes = set(C.objects)
    bola((hx, 0, cz), .225, PELE, (1, .95, 1.08)); bola((hx + .23, 0, cz - .01), .052, PELE); 
    for s in (-1, 1): bola((hx + .15, s * .11, cz - .035), .075, mat((.75, .25, .17), .5)); bola((hx + .195, s * .08, cz + .065), .024, OLHO); pelo(massa([((hx + .2, s * .05, cz + .125), (hx + .16, s * .14, cz + .13), .024, .02)], BARBA, .012, 2), 300, .03)
    pelo(massa([((hx + .06, -.16, cz - .15), (hx + .14, -.1, cz - .3), .075, .13), ((hx + .06, .16, cz - .15), (hx + .14, .1, cz - .3), .075, .13), ((hx + .16, 0, cz - .22), (hx + .2, 0, cz - .52), .16, .085), ((hx + .02, -.19, cz - .02), (hx + .06, -.18, cz - .2), .06, .1), ((hx + .02, .19, cz - .02), (hx + .06, .18, cz - .2), .06, .1)], BARBA, .02, 4), 7000, .05)
    for s in (-1, 1): pelo(massa([((hx + .245, s * .03, cz - .075), (hx + .2, s * .15, cz - .13), .045, .025)], BARBA, .012, 2), 900, .028)
    massa([((hx - .02, 0, cz + .22), (hx - .06, 0, cz + .36), .195, .17), ((hx - .06, 0, cz + .36), (hx - .24, -.04, cz + .46), .15, .1), ((hx - .24, -.04, cz + .46), (hx - .48, -.1, cz + .38), .095, .06)], VERM, .025, 5)
    pelo(bola((hx - .55, -.12, cz + .33), .095, BRANCO), 1800, .05)
    bpy.ops.mesh.primitive_torus_add(major_radius=.195, minor_radius=.05, major_segments=64, location=(hx - .03, 0, cz + .235), rotation=(0, -.12, 0)); o = bpy.context.object
    for k in list(o.users_collection): k.objects.unlink(o)
    pelo(liga(o, BRANCO), 3500, .028)
    from mathutils import Matrix
    novos = [o for o in C.objects if o not in antes]; h = bpy.data.objects.new('cabeca', None); C.objects.link(h); h.location = (hx, 0, cz); h.rotation_euler = (0, 0, -.95)
    for o in novos: o.parent = h; o.matrix_parent_inverse = Matrix.Translation((-hx, 0, -cz))
    # renas e rédeas
    for i, (rx, ry) in enumerate([(2.75, -.5), (2.95, .55), (5.0, -.5), (5.2, .55)]):
        rena(rx, ry, (i * 1.7 + .3) % 2 - .6)
        fio([(x + .84, -.22 if ry < 0 else .22, 1.42), (rx - 1.2, ry, 1.32), (rx - .28, ry, 1.42), (rx + .7, ry - .02, 1.72)], .013, COURO)
        fio([(1.35, ry * .7, .75), (rx - .9, ry, .95), (rx - .28, ry - .3, 1.05)], .016, COURO)

def luz(p, alvo, e, tam, cor):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = tam; l.color = cor; o = bpy.data.objects.new('l', l); C.objects.link(o); o.location = p; o.rotation_euler = (V(alvo) - V(p)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam
if qual.startswith('treno'):
    treno(qual == 'treno-quati'); al = V((2.32, 0, 1.36)); p = V((4.6, -15.5, 4.1)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 8.7; S.render.resolution_y = round(larg * .47)
    luz((1, -8, 8), al, 1500, 4, (1, .9, .78)); luz((-5, 5, 6), al, 1700, 3, (.5, .7, 1)); luz((9, 4, 5), al, 1300, 3, (.55, .74, 1)); luz((3, -6, -4), al, 260, 5, (.5, .65, 1))
else:
    quati((0, 0, 0), 1, qual == 'quati-bravo', True, .22); al = V((.16, 0, .62)); p = V((.5, -7, 1.5)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.35; S.render.resolution_y = larg
    luz((-2, -4, 3.6), al, 260, 2, (1, .92, .8)); luz((-2.5, 2.5, 2.5), al, 300, 1.5, (.55, .74, 1)); luz((3, 1.5, 2), al, 260, 1.5, (.6, .77, 1)); luz((2, -5, .5), al, 60, 3, (.8, .85, 1))
cam.location = p; cam.rotation_euler = (al - p).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.35, .45, .65, 1); bg.inputs[1].default_value = .35
S.render.engine = 'CYCLES'; S.cycles.samples = am; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.resolution_x = larg; S.render.resolution_percentage = 100
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = saida
bpy.ops.render.render(write_still=True)
