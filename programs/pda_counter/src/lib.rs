use anchor_lang::prelude::*;

declare_id!("66Lc46KYADAyfqSC8LUhtztiYCMTmLYjBQpj6Kw3rpxA");

#[program]
pub mod pda_counter {
    use super::*;

    /// Cria o contador do usuario. A conta vive num PDA derivado de
    /// [b"counter", authority], entao cada carteira tem exatamente um contador.
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let counter = &mut ctx.accounts.counter;
        counter.authority = ctx.accounts.authority.key();
        counter.count = 0;
        counter.bump = ctx.bumps.counter; // guarda o bump canonico (economiza CU)

        emit!(CounterInitialized {
            authority: counter.authority,
            count: counter.count,
        });

        msg!("Counter criado para {}", counter.authority);
        Ok(())
    }

    /// Soma 1 ao contador. So a authority dona do PDA consegue chamar.
    pub fn increment(ctx: Context<Increment>) -> Result<()> {
        let counter = &mut ctx.accounts.counter;
        counter.count = counter.count.checked_add(1).ok_or(CounterError::Overflow)?;

        emit!(CounterIncremented {
            authority: counter.authority,
            count: counter.count,
        });

        msg!("Counter de {} agora em {}", counter.authority, counter.count);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Counter::INIT_SPACE,
        seeds = [b"counter", authority.key().as_ref()],
        bump
    )]
    pub counter: Account<'info, Counter>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Increment<'info> {
    #[account(
        mut,
        has_one = authority @ CounterError::Unauthorized,
        seeds = [b"counter", authority.key().as_ref()],
        bump = counter.bump
    )]
    pub counter: Account<'info, Counter>,
    pub authority: Signer<'info>,
}

#[account]
#[derive(InitSpace)]
pub struct Counter {
    pub authority: Pubkey,
    pub count: u64,
    pub bump: u8,
}

#[event]
pub struct CounterInitialized {
    pub authority: Pubkey,
    pub count: u64,
}

#[event]
pub struct CounterIncremented {
    pub authority: Pubkey,
    pub count: u64,
}

#[error_code]
pub enum CounterError {
    #[msg("Apenas a authority dona do contador pode altera-lo")]
    Unauthorized,
    #[msg("O contador estourou o limite de u64")]
    Overflow,
}
