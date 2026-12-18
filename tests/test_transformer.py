import polib
import pytest

from mex.editor.transformer import (
    EXPLICIT_FIELD_TYPES,
    DuplicateKeyError,
    transform_pofile_to_message_format_json,
)


@pytest.mark.parametrize(
    ("pofile_content", "expected_json"),
    [
        (
            """msgctxt "Resource"
msgid "accessPlatform.singular"
msgid_plural "accessPlatform.plural"
msgstr[0] "Zugriffsplattform"
msgstr[1] "Zugriffsplattformen"

msgctxt "Resource"
msgid "accessPlatform.description"
msgstr "Zugriffsplattform für die Daten"

msgid "accessRestriction.singular"
msgstr "Zugriffsbeschränkung" """,
            {
                "Resource.accessPlatform": "{count, plural, one {Zugriffsplattform} other {Zugriffsplattformen}}",
                "Resource.accessPlatform.description": "Zugriffsplattform für die Daten",
                "accessRestriction": "Zugriffsbeschränkung",
            },
        )
    ],
)
def test_transform_pofile_to_message_format_json(
    pofile_content: str, expected_json: dict[str, str]
) -> None:
    po = polib.pofile(pofile_content)
    assert (
        transform_pofile_to_message_format_json(
            po, add_explicit_field_for_entity_types=False
        )
        == expected_json
    )


@pytest.mark.parametrize(
    ("pofile_content"),
    [
        (
            """msgctxt "Resource"
msgid "accessPlatform.singular"
msgid_plural "accessPlatform.plural"
msgstr[0] "Zugriffsplattform"
msgstr[1] "Zugriffsplattformen"

msgid "Resource.accessPlatform"
msgstr "Zugriffsplattform für die Daten" """
        )
    ],
)
def test_transform_pofile_to_message_format_json_duplicate_key(
    pofile_content: str,
) -> None:
    po = polib.pofile(pofile_content)
    with pytest.raises(DuplicateKeyError):
        transform_pofile_to_message_format_json(
            po, add_explicit_field_for_entity_types=False
        )


def test_transform_pofile_to_message_format_json_skips_empty_msgid() -> None:
    entries = [
        polib.POEntry(msgid="", msgstr="ignored"),
        polib.POEntry(
            msgid="accessRestriction.singular", msgstr="Zugriffsbeschränkung"
        ),
    ]
    assert transform_pofile_to_message_format_json(
        entries, add_explicit_field_for_entity_types=False
    ) == {"accessRestriction": "Zugriffsbeschränkung"}


def test_transform_pofile_to_message_format_json_adds_explicit_fields() -> None:
    entries = [
        polib.POEntry(msgid="accessRestriction", msgstr="AddMore"),
        polib.POEntry(msgid="accessRestriction.plural", msgstr="AddMore.plural"),
        polib.POEntry(msgid="Entity.dontAddMore", msgstr="DontAddMore"),
        polib.POEntry(msgid="Entity.dontAddMore.plural", msgstr="DontAddMore.plural"),
    ]
    type_additions = {f"{x}.accessRestriction": "AddMore" for x in EXPLICIT_FIELD_TYPES}
    plural_type_additions = {
        f"{x}.accessRestriction.plural": "AddMore.plural" for x in EXPLICIT_FIELD_TYPES
    }
    assert transform_pofile_to_message_format_json(entries) == {
        "accessRestriction": "AddMore",
        **type_additions,
        "accessRestriction.plural": "AddMore.plural",
        **plural_type_additions,
        "Entity.dontAddMore": "DontAddMore",
        "Entity.dontAddMore.plural": "DontAddMore.plural",
    }
