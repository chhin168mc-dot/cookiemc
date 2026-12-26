"""Bundle every built jar into one.

Forge 1.12.2 classes sit at the root (Forge reads them, ignores the rest).
Each Fabric build is nested under META-INF/jars; Fabric Loader picks the one
whose "minecraft" dependency matches the running game.
"""
import io, json, pathlib, re, sys, zipfile

src, out = pathlib.Path(sys.argv[1]), sys.argv[2]
nested, forge = {}, None
for folder in sorted(src.iterdir()):
    jars = [j for j in folder.rglob("*.jar") if not re.search(r"-(dev|sources)\.jar$", j.name)]
    if not jars:
        continue
    if len(jars) != 1:
        sys.exit(f"{folder.name}: expected one jar, found {[j.name for j in jars]}")
    if folder.name.startswith("forge"):
        forge = jars[0]
        continue
    mc = folder.name.split("-")[-1]
    buf = io.BytesIO()
    with zipfile.ZipFile(jars[0]) as a, zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as b:
        for i in a.infolist():
            data = a.read(i)
            if i.filename == "fabric.mod.json":
                meta = json.loads(data)
                meta["version"] = f"1.0.0+{mc}"
                meta["depends"]["minecraft"] = mc
                data = json.dumps(meta, ensure_ascii=False).encode()
            b.writestr(i, data)
    nested[f"META-INF/jars/khmerchat-{mc}.jar"] = buf.getvalue()

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    if forge:
        with zipfile.ZipFile(forge) as a:
            for i in a.infolist():
                z.writestr(i, a.read(i))
    for name, data in nested.items():
        z.writestr(name, data)
    z.writestr("fabric.mod.json", json.dumps({
        "schemaVersion": 1, "id": "khmerchat-universal", "version": "1.0.0",
        "name": "Khmer Chat Font (all versions)", "environment": "client",
        "jars": [{"file": n} for n in nested]}))
print(f"Forge 1.12.2: {'yes' if forge else 'MISSING'}; Fabric builds: {len(nested)}")
for n in nested:
    print(" ", n)
