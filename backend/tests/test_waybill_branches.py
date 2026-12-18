"""References > Way Bill SD/Branch Names: list, add, rename, delete."""
import asyncio
import inspect
import os
import sys

import pytest
from fastapi import HTTPException

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import main  # noqa: E402


class _Cur:
    def __init__(self, db):
        self.db, self.rows, self.rowcount = db, [], 0

    async def execute(self, sql, params=()):
        self.db["calls"].append((sql, list(params)))
        names = self.db["names"]
        if sql.startswith("SELECT id, name FROM Waybill_Branches"):
            self.rows = sorted(names.items(), key=lambda kv: kv[1])
        elif sql.startswith("SELECT name FROM Waybill_Branches WHERE id"):
            self.rows = [(names[params[0]],)] if params[0] in names else []
        elif sql.startswith("INSERT INTO Waybill_Branches"):
            if params[0] in names.values():
                raise Exception("Violation of UNIQUE KEY constraint")
            names[max(names, default=0) + 1] = params[0]
        elif sql.startswith("UPDATE Waybill_Branches"):
            new, _, _, id_ = params
            if id_ not in names:
                self.rowcount = 0
                return
            if new in names.values():
                raise Exception("Violation of UNIQUE KEY constraint")
            names[id_], self.rowcount = new, 1
        elif sql.startswith("DELETE FROM Waybill_Branches"):
            names.pop(params[0], None)

    async def fetchall(self):
        return self.rows

    async def fetchone(self):
        return self.rows[0] if self.rows else None


class _Conn:
    def __init__(self, db):
        self.db = db

    async def cursor(self):
        return _Cur(self.db)

    async def commit(self):
        pass

    async def close(self):
        pass


@pytest.fixture
def db(monkeypatch):
    state = {"names": {1: "Mawlamyine", 2: "Bago"}, "calls": [], "log": []}

    async def fake_conn():
        return _Conn(state)

    async def fake_log(user_id, action, detail):
        state["log"].append((action, detail))

    monkeypatch.setattr(main, "get_logistic_connection", fake_conn)
    monkeypatch.setattr(main, "log_user_activity", fake_log)
    return state


USER = {"id": 7, "permissions": ["add_reference", "edit_reference", "delete_reference"]}


def test_list_is_sorted_by_name(db):
    assert asyncio.run(main.get_ref_waybill_branches()) == [{"id": 2, "name": "Bago"}, {"id": 1, "name": "Mawlamyine"}]


def test_add_stores_name_and_who_added_it(db):
    asyncio.run(main.add_ref_waybill_branch(main.ReferenceItem(name="Taunggyi"), user=USER))
    assert "Taunggyi" in db["names"].values()
    sql, params = next(c for c in db["calls"] if c[0].startswith("INSERT"))
    assert params[0] == "Taunggyi" and params[2] == 7
    assert db["log"] == [("ADD_REFERENCE", "Added way bill SD/branch name: Taunggyi")]


def test_add_duplicate_is_400(db):
    with pytest.raises(HTTPException) as e:
        asyncio.run(main.add_ref_waybill_branch(main.ReferenceItem(name="Bago"), user=USER))
    assert e.value.status_code == 400 and "already exists" in e.value.detail


def test_rename(db):
    asyncio.run(main.edit_ref_waybill_branch(main.ReferenceEditItem(id=2, new_name="Bago (SD)"), user=USER))
    assert db["names"][2] == "Bago (SD)"


def test_rename_missing_is_404(db):
    with pytest.raises(HTTPException) as e:
        asyncio.run(main.edit_ref_waybill_branch(main.ReferenceEditItem(id=99, new_name="X"), user=USER))
    assert e.value.status_code == 404


def test_rename_to_existing_is_400(db):
    with pytest.raises(HTTPException) as e:
        asyncio.run(main.edit_ref_waybill_branch(main.ReferenceEditItem(id=2, new_name="Mawlamyine"), user=USER))
    assert e.value.status_code == 400


def test_delete(db):
    asyncio.run(main.delete_ref_waybill_branch(1, user=USER))
    assert 1 not in db["names"]
    assert db["log"] == [("DELETE_REFERENCE", "Deleted way bill SD/branch name: Mawlamyine")]


def test_delete_missing_is_404(db):
    with pytest.raises(HTTPException) as e:
        asyncio.run(main.delete_ref_waybill_branch(99, user=USER))
    assert e.value.status_code == 404


@pytest.mark.parametrize("fn,perm", [("add_ref_waybill_branch", "add_reference"),
                                     ("edit_ref_waybill_branch", "edit_reference"),
                                     ("delete_ref_waybill_branch", "delete_reference")])
def test_changes_need_reference_permissions(fn, perm):
    dep = inspect.signature(getattr(main, fn)).parameters["user"].default.dependency
    with pytest.raises(HTTPException) as e:
        asyncio.run(dep(current_user={"id": 1, "permissions": ["view_references"]}))
    assert e.value.status_code == 403 and perm in e.value.detail
