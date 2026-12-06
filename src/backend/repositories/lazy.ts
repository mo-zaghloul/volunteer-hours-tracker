/**
 * Creates the real repository on first use, so tests of other features never need a database client.
 * Same idea as `lazyHoursRepository`, written once for the stretch repositories.
 */
export function lazy<T extends object>(create: () => T): T {
  let real: T | undefined;
  return new Proxy({} as T, {
    get(_target, property) {
      real ??= create();
      const value: unknown = Reflect.get(real, property);
      return typeof value === 'function' ? value.bind(real) : value;
    },
  });
}
