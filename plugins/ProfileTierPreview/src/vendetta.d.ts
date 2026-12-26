declare module "@vendetta/plugin" {
  export const storage: Record<string, any>;
}

declare module "@vendetta/storage" {
  export function useProxy<T extends object>(target: T): T;
}

declare module "@vendetta/patcher" {
  export function after(
    methodName: string,
    target: Record<string, any>,
    callback: (args: unknown[], res: any) => any
  ): () => void;
}

declare module "@vendetta/metro" {
  export function findByProps(...props: string[]): any;
  export function findByName(name: string, defaultExport?: boolean): any;
  export function findByStoreName(name: string): any;
  export function findStore(name: string): any;
}

declare module "@vendetta/metro/common" {
  export const FluxDispatcher: any;
}

declare module "@vendetta/ui/components" {
  export const Forms: {
    FormRow: any;
    FormArrow: any;
    FormSection: any;
    FormRadioRow: any;
    FormSwitchRow: any;
    FormInput: any;
    FormText: any;
  };
  export const General: {
    ScrollView: any;
    View: any;
    Text: any;
    TextInput: any;
    TouchableOpacity: any;
  };
}

declare module "react" {
  export interface ReactNode {}
  export interface MutableRefObject<T> {
    current: T;
  }
  export function useState<T>(
    initial: T | (() => T)
  ): [T, (v: T | ((prev: T) => T)) => void];
  export function useEffect(
    effect: () => void | (() => void),
    deps?: ReadonlyArray<unknown>
  ): void;
  export function useMemo<T>(factory: () => T, deps?: ReadonlyArray<unknown>): T;
  export function useRef<T>(initial: T): MutableRefObject<T>;
  const React: any;
  export default React;
}

declare module "react-native" {
  export const ScrollView: any;
  export const View: any;
  export const Text: any;
  export const TextInput: any;
  export const TouchableOpacity: any;
  export interface ViewStyle {}
  export interface TextStyle {}
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
