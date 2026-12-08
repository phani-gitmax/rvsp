import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import { DEFAULT_COUNTRY } from "./validation";

export interface CountryOption {
  code: CountryCode;
  dialCode: string;
  label: string;
}

/** Countries for the phone selector: India first, then alphabetical by name. */
export function getCountryOptions(locale = "en"): CountryOption[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null; // Very old in-app browsers: fall back to ISO codes.
  }

  const options = getCountries().map((code) => {
    const dialCode = `+${getCountryCallingCode(code)}`;
    const name = names?.of(code) ?? code;
    return { code, dialCode, label: `${name} (${dialCode})` };
  });

  options.sort((a, b) => a.label.localeCompare(b.label, locale));
  const defaultIndex = options.findIndex((o) => o.code === DEFAULT_COUNTRY);
  if (defaultIndex > 0) options.unshift(...options.splice(defaultIndex, 1));
  return options;
}
