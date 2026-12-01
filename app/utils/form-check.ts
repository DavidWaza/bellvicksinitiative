import { ValidationError, type AnySchema, type InferType } from "yup";

/**
 * Checks a form against its shared yup schema (the same one the server uses) and returns either
 * the clean values or an error message per field path ("story.intro", "variants[0].stock"…),
 * so mistakes show beside the right box. A form-level rule's error goes under `_form`.
 */
export async function checkForm<S extends AnySchema>(
  schema: S,
  value: unknown,
): Promise<{ value: InferType<S> } | { errors: Record<string, string> }> {
  try {
    return { value: await schema.validate(value, { abortEarly: false, stripUnknown: true }) };
  } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    const errors: Record<string, string> = {};
    for (const err of e.inner.length ? e.inner : [e]) errors[err.path || "_form"] ??= err.message;
    return { errors };
  }
}
