"""Read-only Zotero collection snapshots from local storage or the loopback API."""
from __future__ import annotations
import re
import shutil
import sqlite3
import tempfile
from collections import defaultdict
from contextlib import closing
from pathlib import Path, PureWindowsPath

VALID = re.compile(r"[A-Za-z0-9_-]{1,64}")


def attachment_key(source):
    """Recover a stable attachment key even for previously imported storage paths."""
    if source.get("kind") != "Zotero":
        return ""
    sid = source["sid"]
    if sid.startswith("zotero:"):
        return sid.split(":")[-1].upper()
    # Read existing collection keys even when a Windows library is moved to POSIX.
    return PureWindowsPath(source["path"]).parent.name.upper()


def snapshot(nodes, members, ignored=()):
    # Collection identity survives a move or a rename. Exclude descendants of trash.
    live = {}
    for key, (label, parent) in nodes.items():
        seen = set()
        current = key
        while current in nodes and current not in seen:
            seen.add(current)
            current = nodes[current][1]
        if not current:
            live[key] = {"name": label, "parent": parent}
    return {"nodes": live,
            "members": {k: sorted(v & live.keys()) for k, v in members.items()},
            "ignored": sorted(ignored)}


def _snapshot_files(source, dest):
    """Never open the user's live DB with SQLite. WAL recovery stays in scratch."""
    paths = [source, Path(str(source) + "-wal"), Path(str(source) + "-journal")]

    def versions():
        return [(p, s.st_size, s.st_mtime_ns) for p in paths
                if p.is_file() and (s := p.stat()).st_size]

    before = versions()
    if not before or before[0][0] != source or any(p == paths[2] for p, _, _ in before):
        raise OSError("Zotero library busy / Zotero 正在写入，请稍后同步")
    for p, _, _ in before:
        shutil.copyfile(p, dest/p.name)
    if versions() != before:
        raise OSError("Zotero library changed / Zotero 正在写入，请稍后同步")
    return dest/source.name


def storage_snapshot(folder):
    source = Path(folder).parent / "zotero.sqlite"
    if not source.is_file():
        return None
    with tempfile.TemporaryDirectory(prefix="sciplot-zotero-") as tmp:
        copy = _snapshot_files(source, Path(tmp))
        with closing(sqlite3.connect(copy.as_uri()+"?mode=ro", uri=True)) as db:
            db.execute("PRAGMA trusted_schema=OFF")
            db.execute("PRAGMA query_only=ON")
            if db.execute("PRAGMA quick_check(1)").fetchone()[0] != "ok":
                raise ValueError("Zotero snapshot incomplete / 暂时无法完整读取分类")
            rows = db.execute("""
                SELECT c.collectionID, c.collectionName, c.parentCollectionID, c.libraryID, c.key
                FROM collections c LEFT JOIN deletedCollections d USING(collectionID)
                WHERE d.collectionID IS NULL
            """).fetchall()
            ids = {i: f"{lib}:{key}" for i, _, _, lib, key in rows}
            nodes = {ids[i]: (name, ids.get(parent, "trash") if parent else "")
                     for i, name, parent, _, _ in rows}
            members, ignored = defaultdict(set), set()
            for key, cid, deleted, parent_deleted in db.execute("""
                SELECT item.key, ci.collectionID, di.itemID, dp.itemID
                FROM itemAttachments a JOIN items item ON item.itemID=a.itemID
                LEFT JOIN collectionItems ci ON ci.itemID=COALESCE(a.parentItemID, a.itemID)
                                             OR ci.itemID=a.itemID
                LEFT JOIN deletedItems di ON a.itemID=di.itemID
                LEFT JOIN deletedItems dp ON a.parentItemID=dp.itemID
            """):
                key = key.upper()
                if deleted or parent_deleted:
                    ignored.add(key)
                else:
                    members[key].update([ids[cid]] if cid in ids else [])
            return snapshot(nodes, members, ignored)


def paged(get, route):
    start, seen = 0, set()
    while True:
        rows = get(route + f"limit=100&start={start}")
        if not isinstance(rows, list):
            raise ValueError("Unexpected Zotero response")
        for item in rows:
            key = item["key"]
            if not VALID.fullmatch(key) or key in seen:
                raise ValueError("Unexpected Zotero key")
            seen.add(key)
            yield item
        if len(rows) < 100:
            break
        start += len(rows)


def api_snapshot(get, attachments):
    # The API endpoint is /users/0 (personal library). Its storage library ID is 1.
    nodes = {}
    for item in paged(get, "/collections?"):
        c = item["data"]
        parent = c.get("parentCollection")
        nodes["1:"+item["key"]] = (c["name"], "1:"+parent if parent else "")
    parents = {a["data"].get("parentItem") for a in attachments}
    groups = {r["key"]: r["data"].get("collections", [])
              for r in paged(get, "/top?") if r["key"] in parents}
    members = {}
    for item in attachments:
        data = item["data"]
        keys = set(groups.get(data.get("parentItem"), []))
        keys.update(data.get("collections", []))
        members[item["key"].upper()] = {"1:"+key for key in keys}
    return snapshot(nodes, members)
