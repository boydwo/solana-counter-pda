/**
 * Interage com o pda_counter na devnet: deriva o PDA do contador da carteira,
 * chama initialize (se ainda nao existir) e depois increment, imprimindo as
 * assinaturas das transacoes.
 *
 * Uso:
 *   ANCHOR_PROVIDER_URL=https://api.devnet.solana.com \
 *   ANCHOR_WALLET=~/.config/solana/id.json \
 *   yarn ts-node app/interact.ts
 */
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import idl from "../target/idl/pda_counter.json";

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = new anchor.Program(idl as anchor.Idl, provider) as Program;

  const [counterPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("counter"), provider.wallet.publicKey.toBuffer()],
    program.programId
  );

  console.log("Program ID:", program.programId.toBase58());
  console.log("Counter PDA:", counterPda.toBase58());

  const existente = await (program.account as any).counter.fetchNullable(counterPda);
  if (!existente) {
    const initSig = await program.methods
      .initialize()
      .accounts({ counter: counterPda, authority: provider.wallet.publicKey })
      .rpc();
    console.log("initialize tx:", initSig);
  } else {
    console.log("contador ja existe, pulando initialize (count atual:", existente.count.toString() + ")");
  }

  const incSig = await program.methods
    .increment()
    .accounts({ counter: counterPda, authority: provider.wallet.publicKey })
    .rpc();
  console.log("increment tx:", incSig);

  const conta = await (program.account as any).counter.fetch(counterPda);
  console.log("count final:", conta.count.toString());
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
