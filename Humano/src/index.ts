import "dotenv/config";
import * as readline from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import validator from 'validator';
import Client from "ssh2-sftp-client";
import { writeFile, unlink } from "fs/promises";

const rl = readline.createInterface({ input, output });

enum Validacion {
    String,
    Identification,
    Number,
    Date,
    Email,
    Boolean,
    HealthPlan,
    AffiliationStatus
}

enum BooleanEnum {
    S,
    N
}

enum HealthPlan {
    BASIC = "BASICO",
    STANDARD = "ESTANDAR",
    PREMIUM = "PREMIUM",
    VIP = "VIP",
}

enum AffiliationStatus {
    ACTIVE = "ACTIVO",
    SUSPENDED = "SUSPENDIDO",
    CANCELLED = "CANCELADO",
    PENDING = "PENDIENTE",
}

class Affiliation {
    constructor(
        public nationalId: string,
        public plan: HealthPlan,
        public status: AffiliationStatus,
        public affiliationDate?: Date
    ) { }
}

async function ask(question: string, type: Validacion): Promise<string> {
    return new Promise(async (resolve) => {
        rl.question(question, async (answer: string) => {
            let isValid: boolean = true;
            switch (type) {
                case Validacion.String:
                    isValid = !!answer.trim();
                    break;
                case Validacion.Identification:
                    isValid = !!answer.trim() && isValidDominicanCedula(answer);
                    break;
                case Validacion.Number:
                    isValid = !isNaN(Number(answer)) && Number(answer) > 0;
                    break;
                case Validacion.Date:
                    isValid = isValidDate(parseDate(answer));
                    break;
                case Validacion.Email:
                    isValid = answer.trim() == "" || validator.isEmail(answer);
                    break;
                case Validacion.Boolean:
                    answer = answer.toUpperCase();
                    isValid = Object.values(BooleanEnum).includes(answer as unknown as BooleanEnum);
                    break;
                case Validacion.HealthPlan:
                    answer = answer.toUpperCase();
                    isValid = Object.values(HealthPlan).includes(answer as HealthPlan);
                    break;
                case Validacion.AffiliationStatus:
                    answer = answer.toUpperCase();

                    isValid = Object.values(AffiliationStatus).includes(answer as AffiliationStatus);
                    break;
            }
            if (isValid) {
                resolve(answer)
            } else {
                resolve(await ask(question, type))
            }
        });
    });
}

function parseDate(dateString: string): Date {
    const [day, month, year] = dateString.split('/').map(Number);

    return new Date(year ?? 0, (month ?? 0) - 1, day);
}

function isValidDate(date: Date): boolean {
    return !isNaN(date.getTime());
}

function isValidDominicanCedula(cedula: string): boolean {
    // Eliminar espacios y guiones
    const clean = cedula.replace(/[-\s]/g, "");

    // Debe tener exactamente 11 dígitos
    if (!/^\d{11}$/.test(clean)) {
        return false;
    }

    let sum = 0;

    // Solo se procesan los primeros 10 dígitos
    for (let i = 0; i < 10; i++) {
        let digit = parseInt(clean[i]!, 10);

        // Multiplicar posiciones pares (0,2,4...) por 1
        // e impares (1,3,5...) por 2
        if (i % 2 !== 0) {
            digit *= 2;

            // Si el resultado es mayor que 9, sumar sus dígitos
            if (digit > 9) {
                digit = Math.floor(digit / 10) + (digit % 10);
            }
        }

        sum += digit;
    }

    const checkDigit = (10 - (sum % 10)) % 10;

    return checkDigit === parseInt(clean[10]!, 10);
}

async function sendToSFTPGO(affiliation: Affiliation) {
    const sftp = new Client();

    const fileName = `./${affiliation.nationalId}_${new Date().getTime()}.json`;

    await writeFile(
        fileName,
        JSON.stringify(affiliation)
    );

    await sftp.connect({
        host: process.env.SFTP_HOST!,
        port: Number(process.env.SFTP_PORT),
        username: process.env.SFTP_USERNAME!,
        password: process.env.SFTP_PASSWORD!
    });

    await sftp.put(
        fileName,
        fileName
    );

    await unlink(fileName);

    await sftp.end();
}

async function main(): Promise<void> {

    while (true) {
        const nationalId: string = await ask("Cedula: ", Validacion.Identification);
        const plan: HealthPlan = await ask("Plan (BASICO/ESTANDAR/PREMIUM/VIP): ", Validacion.HealthPlan) as HealthPlan;
        const status: AffiliationStatus = await ask("Estado (ACTIVO/SUSPENDIDO/CANCELADO/PENDIENTE): ", Validacion.AffiliationStatus) as AffiliationStatus;
        let affiliationDate: Date | undefined = undefined;

        if (status == AffiliationStatus.ACTIVE) {
            affiliationDate = parseDate(await ask("Fecha de Afiliacion (DD/MM/YYYY): ", Validacion.Date));
        }

        const affiliation: Affiliation = new Affiliation(nationalId, plan, status, affiliationDate);

        await sendToSFTPGO(affiliation);

        console.clear();

        console.log("\nDatos cargados con exito\n");
    }
}

await main();