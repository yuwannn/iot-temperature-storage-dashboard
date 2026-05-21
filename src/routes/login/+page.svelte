<script>
    import { auth } from '$lib/firebase';
    import { signInWithEmailAndPassword } from 'firebase/auth';
    import { goto } from '$app/navigation';

    let email = $state('');
    let password = $state('');
    let errorMessage = $state('');
    let isLoading = $state(false);

    async function handleLogin(event) {
        event.preventDefault();
        isLoading = true;
        errorMessage = '';

        try {
            await signInWithEmailAndPassword(auth, email, password);
            goto('/');
        } catch (error) {
            errorMessage = "AKSES DITOLAK: Kredensial tidak valid.";
            console.error(error);
        } finally {
            isLoading = false;
        }
    }
</script>

<svelte:head>
    <title>TemperatureMonitoring | Login</title>
</svelte:head>

<div class="fixed inset-0 w-full h-full bg-slate-950 flex flex-col justify-center items-center px-4 font-sans text-white bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black overflow-hidden select-none">
    
    <div class="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full"></div>
    <div class="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full"></div>

    <div class="absolute top-6 left-6 flex items-center gap-2">
        <div class="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-pulse"></div>
        <h1 class="text-sm font-black tracking-[0.3em] text-cyan-500">TEMPERATURE<span class="text-gray-500">MONITORING</span></h1>
    </div>

    <div class="w-full max-w-[380px] p-8 rounded-3xl bg-slate-900/40 border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] backdrop-blur-md relative z-10">
        
        <div class="text-center mb-8">
            <h2 class="text-2xl font-black tracking-[0.15em] uppercase text-white">
                System <span class="text-cyan-400">Login</span>
            </h2>
            <p class="text-[9px] text-gray-500 font-mono tracking-widest mt-1.5 uppercase">Authorized Personnel Only</p>
        </div>

        {#if errorMessage}
            <div class="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-[11px] font-mono text-center">
                {errorMessage}
            </div>
        {/if}

        <form on:submit={handleLogin} class="flex flex-col gap-5">
            <div class="flex flex-col gap-2">
                <label for="email" class="text-[10px] font-bold text-gray-400 tracking-wider">EMAIL ADDRESS</label>
                <div class="relative">
                    <input type="email" id="email" bind:value={email} required class="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-cyan-500 transition-colors font-mono" placeholder="admin@google.com" />
                    <svg class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 12a4 4 0 11-8 0 4 4 0 018 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206"></path></svg>
                </div>
            </div>

            <div class="flex flex-col gap-2">
                <label for="password" class="text-[10px] font-bold text-gray-400 tracking-wider">PASSWORD</label>
                <div class="relative">
                    <input type="password" id="password" bind:value={password} required class="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-cyan-500 transition-colors font-mono" placeholder="••••••••" />
                    <svg class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                </div>
            </div>

            <button type="submit" disabled={isLoading} class="mt-2 w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs tracking-widest rounded-xl transition-all duration-300 shadow-[0_4px_15px_rgba(6,182,212,0.3)] active:scale-[0.98] uppercase disabled:opacity-50">
                {isLoading ? 'Authenticating...' : 'Access System'}
            </button>
        </form>

        <div class="text-center mt-8">
            <p class="text-[9px] text-gray-600 font-mono tracking-tight">Kelompok 4 Aplikasi Mobile</p>
        </div>
    </div>
</div>