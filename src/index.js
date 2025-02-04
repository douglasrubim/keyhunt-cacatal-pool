import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import fs from "node:fs/promises";
import CoinKey from "coinkey";
import "dotenv/config";

const apiUrl = process.env.API_URL;
const poolToken = process.env.POOL_TOKEN;
const additionalAddress = process.env.ADDITIONAL_ADDRESS;

if (!apiUrl) throw new Error("API_URL is required in .env file");
if (!poolToken) throw new Error("POOL_TOKEN is required in .env file");
if (!additionalAddress)
	throw new Error("ADDITIONAL_ADDRESS is required in .env file");

async function fetchBlockData() {
	try {
		const response = await fetch(apiUrl, {
			headers: { "pool-token": poolToken },
		});
		return await response.json();
	} catch (error) {
		console.error("Error fetching block data:", error);

		throw error;
	}
}

async function getInputRanges(blockData) {
	try {
		const addresses = [additionalAddress, ...blockData.checkwork_addresses];
		await fs.writeFile("input.txt", addresses.join("\n"), "utf-8");
	} catch (error) {
		console.error("Failed to write addresses to input.txt:", error);
	}

	const { start, end } = blockData.range;
	const rangeStart = BigInt(start);
	const rangeEnd = BigInt(end);
	return { rangeStart, rangeEnd };
}

async function loadAddresses() {
	try {
		const data = await fs.readFile("input.txt", "utf-8");
		return data
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter(Boolean);
	} catch (error) {
		console.error("Error reading input.txt:", error);
		throw error;
	}
}

async function updateRangeStartWithProgress(rangeStart, rangeEnd) {
	try {
		if (existsSync("progress.txt")) {
			const progressData = (await fs.readFile("progress.txt", "utf-8")).trim();

			if (progressData) {
				let progressValue;

				if (progressData.startsWith("0x") || progressData.startsWith("0X"))
					progressValue = BigInt(progressData);
				else progressValue = BigInt(`0x${progressData}`);

				if (progressValue >= rangeStart && progressValue <= rangeEnd)
					return progressValue;
			}
		}
	} catch (error) {
		console.error("Error updating range start with progress:", error);
	}

	return rangeStart;
}

function hexToPrivateKey(hexStr) {
	const paddedHex = hexStr.padStart(64, "0");

	return Buffer.from(paddedHex, "hex");
}

function generatePublic(privateKeyBuffer) {
	const key = new CoinKey(privateKeyBuffer);

	key.compressed = true;

	return key.publicAddress;
}

function reportProgress(
	key,
	rangeStart,
	rangeEnd,
	keysSinceLastReport,
	lastReportTime,
	publicKey,
	candidatePrivateKey,
) {
	const now = Date.now();

	if (now - lastReportTime >= 1000) {
		const elapsedSeconds = (now - lastReportTime) / 1000;

		const keysPerSecond = keysSinceLastReport / elapsedSeconds;

		let displaySpeed;
		let unit;

		if (keysPerSecond >= 1e12) {
			displaySpeed = keysPerSecond / 1e12;
			unit = "Tk/s";
		} else if (keysPerSecond >= 1e9) {
			displaySpeed = keysPerSecond / 1e9;
			unit = "Gk/s";
		} else if (keysPerSecond >= 1e6) {
			displaySpeed = keysPerSecond / 1e6;
			unit = "Mk/s";
		} else {
			displaySpeed = keysPerSecond / 1e3;
			unit = "Kk/s";
		}

		const progress = (
			(Number(key - rangeStart) / Number(rangeEnd - rangeStart)) *
			100
		).toFixed(2);

		console.log(
			`[${displaySpeed.toFixed(2)} ${unit}] [${progress}%] PubK: ${publicKey} | Priv: 0x${candidatePrivateKey.toString("hex")}`,
		);

		writeFileSync("progress.txt", key.toString(16));

		return { lastReportTime: now, keysSinceLastReport: 0 };
	}

	return { lastReportTime, keysSinceLastReport };
}

function handleMatchingAddress(publicKey, candidatePrivateKey, addresses) {
	if (!addresses.includes(publicKey)) return;

	console.log(
		`FOUND!!!! 🎉🎉🎉🎉🎉\nPublic key: ${publicKey} | Private key: 0x${candidatePrivateKey.toString("hex")}`,
	);

	appendFileSync(
		"output.txt",
		`${publicKey},0x${candidatePrivateKey.toString("hex")}\n`,
	);
}

function runKeySearch(rangeStart, rangeEnd, addresses) {
	console.log("===================================");
	console.log("       KeyHunt Caçatal Pool      ");
	console.log("===================================");
	console.log(
		`Range:\n  Start:\t${rangeStart.toString(16)}\n  End:\t\t${rangeEnd.toString(16)}`,
	);
	console.log("===================================");

	let keysSinceLastReport = 0;
	let lastReportTime = Date.now();
	let key = rangeStart;

	while (key <= rangeEnd) {
		keysSinceLastReport++;

		const candidateHex = key.toString(16);
		const candidatePrivateKey = hexToPrivateKey(candidateHex);

		const publicKey = generatePublic(candidatePrivateKey);

		const progressInfo = reportProgress(
			key,
			rangeStart,
			rangeEnd,
			keysSinceLastReport,
			lastReportTime,
			publicKey,
			candidatePrivateKey,
		);

		lastReportTime = progressInfo.lastReportTime;
		keysSinceLastReport = progressInfo.keysSinceLastReport;

		handleMatchingAddress(publicKey, candidatePrivateKey, addresses);

		key++;
	}
}

async function clearOutputFile() {
	try {
		await fs.writeFile("output.txt", "");
	} catch (error) {
		console.error("Failed to clear output file:", error);
	}
}

async function processOutputFile() {
	try {
		const inputFile = await fs.readFile("input.txt", "utf-8");

		const addresses = inputFile.split("\n").filter(Boolean).slice(1);

		const outputFile = await fs.readFile("output.txt", "utf-8");

		const addressToPrivateKey = {};

		for (const line of outputFile.split("\n")) {
			const trimmedLine = line.trim();

			if (!trimmedLine) continue;

			const [publicKey, privateKey] = trimmedLine.split(",");

			addressToPrivateKey[publicKey] = privateKey;

			if (additionalAddress === publicKey) {
				console.log(
					`\n=================================================\nFINAL KEY FOUND! 🎉🎉🎉🎉🎉\nPublic key: ${publicKey} | Private key: ${privateKey}\n=================================================`,
				);

				process.exit(0);
			}
		}
		if (Object.keys(addressToPrivateKey).length !== addresses.length) {
			console.log(
				`Found ${Object.keys(addressToPrivateKey).length} out of ${addresses.length} addresses.`,
			);

			await clearOutputFile();

			return;
		}

		const sortedPrivateKeys = addresses
			.map((address) => addressToPrivateKey[address])
			.filter(Boolean);

		const response = await fetch(apiUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"pool-token": poolToken,
			},
			body: JSON.stringify({ privateKeys: sortedPrivateKeys }),
		});

		if (!response.ok)
			console.error("Failed to validate block:", await response.text());
		else console.log("Block validated successfully!");
	} catch (error) {
		console.error("Failed to process output file:", error);
	}
}

async function main() {
	try {
		const blockData = await fetchBlockData();

		const { rangeStart: inputRangeStart, rangeEnd } =
			await getInputRanges(blockData);

		const rangeStart = await updateRangeStartWithProgress(
			inputRangeStart,
			rangeEnd,
		);

		const addresses = await loadAddresses();

		runKeySearch(rangeStart, rangeEnd, addresses);

		await processOutputFile();
	} catch (error) {
		console.error("Error in main execution:", error);
	}
}

(async function run() {
	while (true) {
		await main();

		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
})();
