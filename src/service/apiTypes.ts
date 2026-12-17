export interface Response { status: boolean; message: string }
export interface ResPost<T> extends Response { data: T }
