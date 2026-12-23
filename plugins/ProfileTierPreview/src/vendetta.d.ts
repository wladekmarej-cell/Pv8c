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
  export function findStore(name: string): any;
}

declare module "@vendetta/metro/common" {
  export const FluxDispatcher: any;
}

declare module "@vendetta/ui/components" {
  export const Forms: {
    FormSection: any;
    FormRadioRow: any;
    FormSwitchRow: any;
    FormInput: any;
    FormText: any;
  };
}
