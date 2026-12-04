import bcrypt from "bcryptjs";

const password = process.argv[2] || "defaultPassword";
const saltRounds = 10;

async function generateHash(): Promise<void> {
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    console.log("Password:", password);
    console.log("Hash:", hash);

    const isValid = await bcrypt.compare(password, hash);
    console.log("Verification:", isValid);
  } catch (error) {
    console.error("Error:", error);
  }
}

generateHash();
