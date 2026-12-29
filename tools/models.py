"""Takes the characters and creatures this game uses out of Bonkblade's models, without the clips and parts it does not.
   python tools/models.py <folder with Bonkblade's models>
KayKit characters are CC0 (Kay Lousberg); the creatures and weapons are our own."""
import json, os, struct, sys
SRC, OUT = sys.argv[1], 'public/models'
CLIPS = ['Idle_Combat', 'Running_A', 'Walking_A', '1H_Ranged_Aiming', '1H_Ranged_Shoot', '2H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', 'Spellcast_Raise', 'Spellcast_Shoot', 'Hit_A', 'Spawn_Ground_Skeletons', 'Throw', 'Jump_Idle', '1H_Melee_Attack_Jump_Chop']
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def prune(src, dst, clips=(), only=None):
    j, blob = load(os.path.join(SRC, src)); j['animations'] = [a for a in j.get('animations', []) if a['name'] in clips]
    if only:
        keep = [i for i, n in enumerate(j['nodes']) if n.get('name') in only]; assert len(keep) == len(only), set(only) - {j['nodes'][i]['name'] for i in keep}
        j['nodes'] = [{k: v for k, v in j['nodes'][i].items() if k != 'children'} for i in keep]; j['scenes'] = [{'nodes': list(range(len(keep)))}]; j['scene'] = 0
        ms = sorted({n['mesh'] for n in j['nodes']}); j['meshes'] = [j['meshes'][m] for m in ms]
        for n in j['nodes']: n['mesh'] = ms.index(n['mesh'])
    used, new, views, out = {}, [], [], bytearray()
    def view(i):
        v = dict(j['bufferViews'][i]); o = v.get('byteOffset', 0); out.extend(b'\0' * (-len(out) % 4)); v.update(buffer=0, byteOffset=len(out)); out.extend(blob[o:o + v['byteLength']]); views.append(v); return len(views) - 1
    def acc(i):
        if i not in used: a = dict(j['accessors'][i]); a['bufferView'] = view(a['bufferView']); new.append(a); used[i] = len(new) - 1
        return used[i]
    for m in j['meshes']:
        for p in m['primitives']:
            p['attributes'] = {k: acc(v) for k, v in p['attributes'].items() if k not in ('TANGENT', 'TEXCOORD_1', 'TEXCOORD_2')}; p['indices'] = acc(p['indices'])
    for a in j['animations']:
        a['channels'] = [c for c in a['channels'] if c['target']['path'] != 'scale']; ss = sorted({c['sampler'] for c in a['channels']}); a['samplers'] = [a['samplers'][s] for s in ss]
        for c in a['channels']: c['sampler'] = ss.index(c['sampler'])
        for s in a['samplers']: s['input'] = acc(s['input']); s['output'] = acc(s['output'])
    for s in j.get('skins', []) if not only else []:
        s['inverseBindMatrices'] = acc(s['inverseBindMatrices'])
    if only: j.pop('skins', None)
    for i in j.get('images', []): i['bufferView'] = view(i['bufferView'])
    j['accessors'], j['bufferViews'] = new, views; out.extend(b'\0' * (-len(out) % 4)); j['buffers'] = [{'byteLength': len(out)}]
    if not j['animations']: del j['animations']
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(os.path.join(OUT, dst), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); print(dst, os.path.getsize(os.path.join(OUT, dst)) // 1024, 'KB')
for n in ('Minion', 'Rogue', 'Warrior', 'Mage'): prune(f'kaykit/Skeleton_{n}.glb', f'skeleton_{n.lower()}.glb', CLIPS if n == 'Minion' else ())
for n in ('Barbarian', 'Knight', 'Rogue', 'Mage'): prune(f'kaykit/{n}.glb', f'{n.lower()}.glb')
prune('criaturas.glb', 'toys.glb', only=['so_brazo', 'so_cabeza', 'so_cuerpo', 'so_pierna', 'so_rifle', 'ga_ala', 'ga_cuerpo'])
prune('mina.glb', 'mine.glb', only=['cg_cuerpo', 'cg_patas', 'cg_pinza', 'dn_cabeza', 'dn_tnt', 'ar_cabeza', 'ar_cuerpo_a', 'ar_pata', 'dr2_broca', 'dr2_cabeza', 'dr2_cuerpo', 'dr2_garra', 'dr2_hombro', 'dr2_pierna', 'mu_ala', 'mu_cuerpo', 'tp_brazo', 'tp_cabeza', 'tp_cuerpo', 'tp_pico', 'tp_pierna'])
prune('mar.glb', 'sea.glb', only=['bz_arpon', 'bz_brazo', 'bz_cabeza', 'bz_cuerpo', 'bz_pierna', 'md_campana', 'md_hilos'])
prune('noche.glb', 'night.glb', only=['sb_cabeza', 'sb_cola', 'sb_cuerpo', 'sb_mano', 'sb_pata'])
prune('armas.glb', 'arms.glb', only=['hoja_esq', 'hacha_esq', 'baston', 'ballesta2', 'escudo'] if False else ['hoja_esq', 'hacha_esq', 'baston', 'ballesta2'])
