import fs from "node:fs";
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
	const response = await fetch(apiUrl, {
		headers: { "pool-token": poolToken },
	});

	return response.json();
}

function getInputRanges(blockData) {
	try {
		fs.writeFileSync(
			"input.txt",
			[additionalAddress, ...blockData.checkwork_addresses].join("\n"),
			"utf-8",
		);
	} catch (error) {
		console.error("Failed to write addresses to input.txt:", error);
	}

	const { start, end } = blockData.range;

	const rangeStart = BigInt(start);
	const rangeEnd = BigInt(end);

	return { rangeStart, rangeEnd };
}

function loadAddresses() {
	const data = fs.readFileSync("input.txt", "utf-8");

	return data
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);
}

function updateRangeStartWithProgress(
	rangeStart,
	rangeEnd,
	progressFile = "progress.txt",
) {
	try {
		const progressData = fs.readFileSync(progressFile, "utf-8").trim();

		if (progressData) {
			let progressValue;

			if (progressData.startsWith("0x") || progressData.startsWith("0X"))
				progressValue = BigInt(progressData);
			else progressValue = BigInt(`0x${progressData}`);

			if (progressValue >= rangeStart && progressValue <= rangeEnd)
				return progressValue;
		}
	} catch {}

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

		fs.writeFileSync("progress.txt", key.toString(16));

		return { lastReportTime: now, keysSinceLastReport: 0 };
	}

	return { lastReportTime, keysSinceLastReport };
}

function handleMatchingAddress(publicKey, candidatePrivateKey, addresses) {
	if (!addresses.includes(publicKey)) return;

	console.log(
		`FOUND!!!! 🎉🎉🎉🎉🎉\nPublic key: ${publicKey} | Private key: 0x${candidatePrivateKey.toString("hex")}`,
	);

	fs.appendFileSync(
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

	let counter = 0;
	let keysSinceLastReport = 0;
	let lastReportTime = Date.now();

	for (let key = rangeStart; key <= rangeEnd; key++) {
		counter++;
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
	}
}

function clearOutputFile() {
	try {
		fs.writeFileSync("output.txt", "");
	} catch (error) {
		console.error("Failed to clear output file:", error);
	}
}

async function processOutputFile() {
	try {
		const inputFile = fs.readFileSync("input.txt", "utf-8");

		const addresses = inputFile.split("\n").filter(Boolean).slice(1);

		const outputFile = fs.readFileSync("output.txt", "utf-8");

		const addressToPrivateKey = {};

		for (const line of outputFile.split("\n")) {
			const trimmedLine = line.trim();

			const [publicKey, privateKey] = trimmedLine.split(",");

			addressToPrivateKey[publicKey] = privateKey;

			if (additionalAddress === publicKey) {
				console.log(
					`\n=================================================\nFINAL KEY FOUND! 🎉🎉🎉🎉🎉\nPublic key: ${publicKey} | Private key: ${privateKey}\n=================================================`,
				);

				process.exit(0);
			}
		}

		if (addressToPrivateKey !== addresses.length) {
			console.log(
				`Found ${Object.keys(addressToPrivateKey).length} out of ${addresses.length} addresses.`,
			);

			return clearOutputFile();
		}

		const sortedAddresses = addresses.reduce((ordered, address) => {
			if (addressToPrivateKey[address] !== undefined)
				ordered[address] = addressToPrivateKey[address];

			return ordered;
		}, {});

		const sortedPrivateKeys = Object.values(sortedAddresses);

		await fetch(apiUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"pool-token": poolToken,
			},
			body: { privateKeys: sortedPrivateKeys },
		});

		console.log("Block validated successfully!");
	} catch (error) {
		console.error("Failed to process output file:", error);
	}
}

async function main() {
	const blockData = await fetchBlockData();

	const { rangeStart: inputRangeStart, rangeEnd } = getInputRanges(blockData);

	const rangeStart = updateRangeStartWithProgress(inputRangeStart, rangeEnd);

	const addresses = loadAddresses();

	runKeySearch(rangeStart, rangeEnd, addresses);

	await processOutputFile();
}

while (true) await main();
