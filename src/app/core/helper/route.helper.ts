import type { ParamMap } from "@angular/router";

export class RouteHelper {
  constructor(private readonly params: ParamMap) {}

  public parseStringParamMap(name: string): string | undefined {
    const data = this.params.get(name);
    return data ?? undefined;
  }

  public parseEnumParamMap<T extends Record<string, string | number>>(
    enumObj: T,
    name: string,
  ): T[keyof T] | undefined {
    const data = this.params.get(name);

    if (!data) {
      return undefined;
    }

    // 1. Check if it matches a numeric enum value
    const numericValue = Number(data);
    if (!isNaN(numericValue) && Object.values(enumObj).includes(numericValue)) {
      return numericValue as T[keyof T];
    }

    // 2. Check if it matches a string enum value
    if (Object.values(enumObj).includes(data)) {
      return data as T[keyof T];
    }

    return undefined;
  }
}
