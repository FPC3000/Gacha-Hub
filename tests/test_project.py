"""Dependency-free checks for the Gacha Hub source assets and data."""

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class ProjectDataTests(unittest.TestCase):
    def test_library_data_has_expected_collections_and_item_fields(self):
        data_path = ROOT / "assets/data/data.json"
        data = json.loads(data_path.read_text(encoding="utf-8"))

        self.assertEqual(set(data), {"games", "launchers"})
        for collection_name in ("games", "launchers"):
            items = data[collection_name]
            self.assertTrue(items, f"{collection_name} should not be empty")
            for item in items:
                with self.subTest(collection=collection_name, item=item.get("name")):
                    self.assertTrue(item.get("name"))
                    self.assertTrue(item.get("launch"))
                    self.assertTrue(item.get("icon"))
                    icon_path = ROOT / item["icon"].removeprefix("./")
                    self.assertTrue(icon_path.is_file(), f"Missing icon: {icon_path}")
                    expected_folder = "games" if collection_name == "games" else "launchers"
                    self.assertEqual(icon_path.parent.name, expected_folder)


class BrowserBehaviorTests(unittest.TestCase):
    def test_background_effect_is_pointer_driven_and_frame_throttled(self):
        script = (ROOT / "assets/js/background.js").read_text(encoding="utf-8")

        self.assertIn('"pointermove"', script)
        self.assertIn("requestAnimationFrame", script)
        self.assertIn("{ passive: true }", script)
        self.assertIn('"pointerleave"', script)

    def test_background_does_not_run_a_continuous_dimming_animation(self):
        stylesheet = (ROOT / "assets/css/gacha.css").read_text(encoding="utf-8")

        self.assertNotIn("gradient-drift", stylesheet)
        self.assertIn("@media (prefers-reduced-motion: reduce)", stylesheet)


if __name__ == "__main__":
    unittest.main(verbosity=2)
