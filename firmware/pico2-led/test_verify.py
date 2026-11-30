import hashlib
import struct
import unittest
from pathlib import Path

from verify import verify_elf, verify_matching, verify_uf2

ARTIFACTS = Path(__file__).resolve().parent / "artifacts"


class FirmwareQualification(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.elf = (ARTIFACTS / "pico2_led.elf").read_bytes()
        cls.uf2 = (ARTIFACTS / "pico2_led.uf2").read_bytes()

    def test_exact_hashes_and_matching_payload(self):
        for line in (ARTIFACTS / "SHA256SUMS").read_text().splitlines():
            expected, name = line.split()
            self.assertEqual(expected, hashlib.sha256((ARTIFACTS / name).read_bytes()).hexdigest())
        entry, pages, matched = verify_matching(self.elf, self.uf2)
        self.assertEqual(entry, 0x10000034)
        self.assertEqual(pages, 26)
        self.assertEqual(matched, 6584)

    def test_wrong_elf_class_is_rejected(self):
        wrong = bytearray(self.elf)
        wrong[4] = 2
        with self.assertRaisesRegex(ValueError, "ELF32"):
            verify_elf(wrong)

    def test_wrong_uf2_family_is_rejected(self):
        wrong = bytearray(self.uf2)
        struct.pack_into("<I", wrong, 512 + 28, 0xE48BFF59)
        with self.assertRaisesRegex(ValueError, "RISC-V"):
            verify_uf2(wrong)

    def test_corrupt_payload_is_rejected(self):
        wrong = bytearray(self.uf2)
        wrong[512 + 32] ^= 1
        with self.assertRaisesRegex(ValueError, "ELF and UF2 differ"):
            verify_matching(self.elf, wrong)

    def test_truncated_payload_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            verify_uf2(self.uf2[:-512])


if __name__ == "__main__":
    unittest.main()
