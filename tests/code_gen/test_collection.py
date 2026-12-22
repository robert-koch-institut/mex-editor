from typing import Annotated

from pydantic import BaseModel, Field

from mex.editor.code_gen.collection import _shared_base
from tests.code_gen.helpers import generate


class NarrowBase(BaseModel):
    v: str
    shared: str


class NarrowSub1(NarrowBase):
    v: Annotated[str, Field(pattern=r"^\d+$")]
    only1: int = 0


class NarrowSub2(NarrowBase):
    only2: int = 0


def test_a_narrowed_base_field_is_re_declared_in_the_subclass() -> None:
    source = generate([NarrowSub1, NarrowSub2])["thing.ts"]
    block = source.split("export const NarrowSub1Schema")[1].split("});")[0]
    assert "NarrowBaseSchema.extend({" in block
    # The narrowed `v` must survive -- .extend() overrides, but only what we emit.
    assert "v: z.string().regex(" in block


def test_an_unchanged_base_field_is_not_re_declared() -> None:
    source = generate([NarrowSub1, NarrowSub2])["thing.ts"]
    block = source.split("export const NarrowSub1Schema")[1].split("});")[0]
    assert "shared:" not in block
    block2 = source.split("export const NarrowSub2Schema")[1].split("});")[0]
    assert "v:" not in block2
    assert "shared:" not in block2


class _PrivateMixin(BaseModel):
    extra: str = ""


class PlainMixin:
    """Not a pydantic model at all."""


class MixinFirstSub(PlainMixin, _PrivateMixin, NarrowBase):
    pass


def test_shared_base_skips_leading_private_and_non_model_mixins() -> None:
    # mex-common declares e.g. `MergedX(_SparseLists, BaseX, MergedItem)`.
    assert _shared_base(MixinFirstSub) is NarrowBase


def test_shared_base_is_none_without_a_domain_base() -> None:
    assert _shared_base(_PrivateMixin) is None


def test_a_base_used_by_a_single_model_is_not_factored_out() -> None:
    source = generate([NarrowSub1])["thing.ts"]
    assert "NarrowBaseSchema" not in source
