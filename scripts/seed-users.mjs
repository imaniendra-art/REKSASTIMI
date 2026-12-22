import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
const defaultPassword = process.env.SEED_DEFAULT_PASSWORD;

if (!uri) {
  throw new Error("MONGODB_URI belum tersedia. Jalankan dari project dengan env aktif.");
}

if (!defaultPassword || defaultPassword.length < 10) {
  throw new Error("SEED_DEFAULT_PASSWORD wajib diisi minimal 10 karakter sebelum menjalankan seed user.");
}

const roles = ["admin", "akademik", "keuangan", "penilai", "mahasiswa"];

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    role: { type: String, enum: roles, required: true, index: true },
    status: { type: String, enum: ["aktif", "nonaktif"], default: "aktif", index: true },
    lastLoginAt: Date
  },
  { timestamps: true }
);

const User = mongoose.models.User ?? mongoose.model("User", userSchema);

const seedUsers = [
  { username: "superadmin", name: "Super Admin REKSA", role: "admin" },
  { username: "akademik", name: "Admin Akademik", role: "akademik" },
  { username: "keuangan", name: "Admin Keuangan", role: "keuangan" },
  { username: "penilai", name: "Tim Penilai", role: "penilai" },
  { username: "mahasiswa", name: "Mahasiswa RPL", role: "mahasiswa" }
];

const passwordHash = await bcrypt.hash(defaultPassword, 10);

await mongoose.connect(uri, { bufferCommands: false });

for (const user of seedUsers) {
  await User.updateOne(
    { username: user.username },
    {
      $setOnInsert: {
        ...user,
        email: `${user.username}@reksa.local`,
        passwordHash,
        status: "aktif"
      }
    },
    { upsert: true }
  );
}

await mongoose.disconnect();

console.log("Seed user selesai. Akun yang sudah ada tidak ditimpa.");
