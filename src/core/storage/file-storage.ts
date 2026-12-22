import fs from "node:fs";
import path from "node:path";
import { StorageError, type Datos } from "../types";
import type { Storage } from "./storage";

export interface FsOps {
  readFileSync: (p: string) => string;
  writeFileSync: (p: string, data: string) => void;
  renameSync: (a: string, b: string) => void;
  existsSync: (p: string) => boolean;
  mkdirSync: (p: string) => void;
}

const realFs: FsOps = {
  readFileSync: (p) => fs.readFileSync(p, "utf8"),
  writeFileSync: (p, d) => fs.writeFileSync(p, d, "utf8"),
  renameSync: (a, b) => fs.renameSync(a, b),
  existsSync: (p) => fs.existsSync(p),
  mkdirSync: (p) => {
    fs.mkdirSync(p, { recursive: true });
  },
};

/** Guarda todo en un archivo JSON local. Escritura atómica (tmp + rename). */
export class FileStorage implements Storage {
  constructor(
    private readonly file: string,
    private readonly ops: FsOps = realFs,
  ) {}

  load(): Datos {
    if (!this.ops.existsSync(this.file)) return { gastos: [], categorias: [] };
    try {
      const d = JSON.parse(this.ops.readFileSync(this.file)) as Partial<Datos>;
      return {
        gastos: d.gastos ?? [],
        categorias: d.categorias ?? [],
        ...(d.categorias_sembradas ? { categorias_sembradas: true } : {}),
      };
    } catch (e) {
      throw new StorageError(`No se pudo leer: ${(e as Error).message}`);
    }
  }

  save(datos: Datos): void {
    try {
      this.ops.mkdirSync(path.dirname(this.file));
      const tmp = this.file + ".tmp";
      this.ops.writeFileSync(tmp, JSON.stringify(datos, null, 2));
      this.ops.renameSync(tmp, this.file);
    } catch (e) {
      throw new StorageError(`No se pudo guardar: ${(e as Error).message}`);
    }
  }
}

/** Almacenamiento en memoria, para pruebas. `fallar` simula un fallo de escritura. */
export class MemoryStorage implements Storage {
  fallar = false;
  constructor(private datos: Datos = { gastos: [], categorias: [] }) {}
  load(): Datos {
    return structuredClone(this.datos);
  }
  save(datos: Datos): void {
    if (this.fallar) throw new StorageError("fallo simulado de escritura");
    this.datos = structuredClone(datos);
  }
}
