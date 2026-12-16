import json
import os
import threading
from pathlib import Path
from typing import Dict, List, Optional, Any
from app.core.config import settings

class LocalFirestoreCollection:
    """Thread-safe persistent local collection emulating Firestore document store."""
    def __init__(self, collection_name: str, base_dir: Path):
        self.name = collection_name
        self.file_path = base_dir / f"{collection_name}.json"
        self._lock = threading.Lock()
        self._ensure_file()

    def _ensure_file(self):
        if not self.file_path.exists():
            with self._lock:
                self.file_path.parent.mkdir(parents=True, exist_ok=True)
                with open(self.file_path, "w", encoding="utf-8") as f:
                    json.dump({}, f, indent=2)

    def _load_data(self) -> Dict[str, Dict[str, Any]]:
        with self._lock:
            try:
                with open(self.file_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                return {}

    def _save_data(self, data: Dict[str, Dict[str, Any]]):
        with self._lock:
            temp_path = self.file_path.with_suffix(".tmp")
            with open(temp_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, default=str)
            temp_path.replace(self.file_path)

    def get(self, doc_id: str) -> Optional[Dict[str, Any]]:
        data = self._load_data()
        return data.get(doc_id)

    def set(self, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        all_data = self._load_data()
        doc = data.copy()
        if "id" not in doc and "doc_id" not in doc:
            doc["id"] = doc_id
        all_data[doc_id] = doc
        self._save_data(all_data)
        return doc

    def update(self, doc_id: str, partial_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        all_data = self._load_data()
        if doc_id not in all_data:
            return None
        all_data[doc_id].update(partial_data)
        self._save_data(all_data)
        return all_data[doc_id]

    def delete(self, doc_id: str) -> bool:
        all_data = self._load_data()
        if doc_id in all_data:
            del all_data[doc_id]
            self._save_data(all_data)
            return True
        return False

    def list_all(self) -> List[Dict[str, Any]]:
        data = self._load_data()
        return list(data.values())

    def query(self, filters: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        items = self.list_all()
        if not filters:
            return items
        filtered = []
        for item in items:
            match = True
            for k, v in filters.items():
                if v is not None and item.get(k) != v:
                    match = False
                    break
            if match:
                filtered.append(item)
        return filtered

class DatabaseClient:
    """Universal Database client that transparently interfaces with Firestore or Local Persistence."""
    def __init__(self):
        self.use_firebase = False
        self.db = None
        self.collections: Dict[str, Any] = {}
        self.data_dir = settings.DATA_DIR / "firestore_collections"
        self.data_dir.mkdir(parents=True, exist_ok=True)

        if settings.FIREBASE_CREDENTIALS_PATH and os.path.exists(settings.FIREBASE_CREDENTIALS_PATH):
            try:
                import firebase_admin
                from firebase_admin import credentials, firestore
                cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
                firebase_admin.initialize_app(cred)
                self.db = firestore.client()
                self.use_firebase = True
                print("Connected to Google Cloud Firestore successfully.")
            except Exception as e:
                print(f"Firebase initialization failed, falling back to local persistent store: {e}")
                self.use_firebase = False

        # Initialize collections
        self.collection_names = [
            "users",
            "colleges",
            "cutoffs",
            "rankings",
            "placements",
            "fees",
            "college_lists",
            "activity_logs",
            "settings"
        ]
        for name in self.collection_names:
            self.collections[name] = LocalFirestoreCollection(name, self.data_dir)

    def get_collection(self, name: str):
        return self.collections.get(name)

    # Convenience document helpers
    def get_doc(self, collection_name: str, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.use_firebase and self.db:
            doc_ref = self.db.collection(collection_name).document(doc_id).get()
            return doc_ref.to_dict() if doc_ref.exists else None
        col = self.get_collection(collection_name)
        return col.get(doc_id) if col else None

    def set_doc(self, collection_name: str, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        if self.use_firebase and self.db:
            self.db.collection(collection_name).document(doc_id).set(data)
            return data
        col = self.get_collection(collection_name)
        return col.set(doc_id, data) if col else data

    def update_doc(self, collection_name: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.use_firebase and self.db:
            self.db.collection(collection_name).document(doc_id).update(data)
            return self.get_doc(collection_name, doc_id)
        col = self.get_collection(collection_name)
        return col.update(doc_id, data) if col else None

    def delete_doc(self, collection_name: str, doc_id: str) -> bool:
        if self.use_firebase and self.db:
            self.db.collection(collection_name).document(doc_id).delete()
            return True
        col = self.get_collection(collection_name)
        return col.delete(doc_id) if col else False

    def list_collection(self, collection_name: str) -> List[Dict[str, Any]]:
        if self.use_firebase and self.db:
            docs = self.db.collection(collection_name).stream()
            return [d.to_dict() for d in docs]
        col = self.get_collection(collection_name)
        return col.list_all() if col else []

    def log_activity(self, user_id: str, user_name: str, action: str, related_id: Optional[str] = None, details: Any = None):
        """Append to activity_logs collection."""
        from datetime import datetime, timezone
        import uuid
        log_id = f"LOG-{uuid.uuid4().hex[:10]}"
        log_entry = {
            "id": log_id,
            "user_id": user_id,
            "user_name": user_name,
            "action": action,
            "related_id": related_id,
            "details": details,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        self.set_doc("activity_logs", log_id, log_entry)
        return log_entry

db = DatabaseClient()
