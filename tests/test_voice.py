import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "skills", "video-toolkit", "scripts"))
import json  # noqa: E402

from voice import dump_timing, gen_ts, heard_diffs, resolve_tts, tok, words_from_transcript  # noqa: E402


def test_gen_ts_exports_narration_and_cue():
    ts = gen_ts({"scan": {"dur": 41.2, "starts": [0.0, 1.5], "durs": [1.2, 3.0]}})
    assert "export const NARRATION" in ts
    assert "export const cue" in ts
    assert '"scan": {"dur": 41.2, "starts": [0.0, 1.5], "durs": [1.2, 3.0]}' in ts


def test_gen_ts_carries_words_and_exports_w():
    ts = gen_ts({"scan": {"dur": 2.0, "starts": [0.0], "durs": [2.0], "words": [["the", 0.1], ["scan", 0.4]]}})
    assert "export const w = " in ts
    assert '"words": [["the", 0.1], ["scan", 0.4]]' in ts
    assert "split(/\\s+/)" in ts                       # the regex survives Python escaping


def test_tok_drops_case_and_punctuation():
    assert [tok(x) for x in ("It's,", "SARIF.", "twenty-seven", "--")] == ["its", "sarif", "twentyseven", ""]


def test_words_from_transcript_keeps_order_and_skips_punctuation():
    doc = {"segments": [{"words": [{"w": "Signs", "s": 1.0}, {"w": "-", "s": 1.2}]},
                        {"words": [{"w": "intuit.", "s": 1.4}]}]}
    assert words_from_transcript(doc) == [["signs", 1.0], ["intuit", 1.4]]


def test_heard_diffs_reports_blurred_words():
    text = ("Connect a GitHub repository. You sign in to it, or paste an access token. "
            "Trustabl enforces the policy, and that's still the rule.")
    heard = ("connect a github repository you sign intuit or paste an access token "
             "trustable and forces the policy and that still the rule").split()
    got = heard_diffs(text, heard, {"Trustabl": "Trustable"})
    assert got == [("in to it,", "intuit"), ("Trustabl enforces", "trustable and forces"), ("that's", "that")]


def test_heard_diffs_skips_numbers_compounds_and_dropped_respellings():
    pmap = {"JSON": "Jason"}
    text = "It covers eleven frameworks, at runtime, as JSON."
    assert heard_diffs(text, ["it", "covers", "11", "frameworks", "at", "run", "time", "as", "json"], pmap) == []
    assert heard_diffs("That's still true.", ["that", "still", "true"], {}) == [("That's", "that")]
    assert heard_diffs("One two three.", ["one", "three"], {}) == [("two", "")]


def test_dump_timing_is_json_with_one_line_per_section():
    t = {"b": {"dur": 1.0, "starts": [0.0], "durs": [1.0]}, "a": {"dur": 2.0, "starts": [0.0], "durs": [2.0]}}
    out = dump_timing(t)
    assert json.loads(out) == t
    assert out.splitlines()[1].startswith(' "a": ') and len(out.splitlines()) == 4


def test_gen_ts_is_sorted_and_stable():
    a = gen_ts({"b": {"dur": 1, "starts": [0], "durs": [1]}, "a": {"dur": 2, "starts": [0], "durs": [2]}})
    b = gen_ts({"a": {"dur": 2, "starts": [0], "durs": [2]}, "b": {"dur": 1, "starts": [0], "durs": [1]}})
    assert a == b and a.index('"a"') < a.index('"b"')


def test_resolve_tts_precedence():
    profile = {"voice": "en-US-AvaNeural", "rate": "-7%"}
    assert resolve_tts({}, profile, {}) == {"engine": "edge", "voice": "en-US-AvaNeural", "rate": "-7%"}
    narr = {"tts": {"engine": "kokoro", "voice": "af_heart", "speed": 0.93}}
    assert resolve_tts(narr, profile, {})["engine"] == "kokoro"
    cli = {"engine": "chatterbox", "voice": "default"}
    got = resolve_tts(narr, {**profile, "tts": {"engine": "edge"}}, cli)
    assert got["engine"] == "chatterbox" and got["voice"] == "default" and got["speed"] == 0.93
