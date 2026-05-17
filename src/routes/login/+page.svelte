<script>
    import { auth } from '$lib/firebase';
    import { signInWithEmailAndPassword } from 'firebase/auth';
    import { goto } from '$app/navigation';

    let email = $state('');
    let password = $state('');
    let errorMessage = $state('');
    let isLoading = $state(false);

    // Fungsi yang berjalan saat tombol login ditekan
    async function handleLogin(event) {
        event.preventDefault(); // Mencegah web reload
        isLoading = true;
        errorMessage = '';

        try {
            // Mengetuk pintu Firebase Auth
            await signInWithEmailAndPassword(auth, email, password);
            // Jika berhasil, langsung teleportasi ke Dashboard utama
            goto('/');
        } catch (error) {
            errorMessage = "Akses Ditolak! Email atau Password salah.";
            console.error(error);
        } finally {
            isLoading = false;
        }
    }
</script>

<svelte:head>
    <title>System Login | StorageNexus</title>
</svelte:head>

<div class="min-h-[70vh] flex flex-col justify-center items-center">
    <div class="w-full max-w-md p-8 rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl relative overflow-hidden">
        
        <div class="absolute -top-20 -left-20 w-40 h-40 bg-cyan-500/20 blur-3xl rounded-full"></div>
        <div class="absolute -bottom-20 -right-20 w-40 h-40 bg-indigo-500/20 blur-3xl rounded-full"></div>

        <div class="relative z-10 text-center mb-8">
            <h2 class="text-2xl font-bold tracking-widest text-white mb-2">SYSTEM <span class="text-cyan-400">LOGIN</span></h2>
            <p class="text-xs text-gray-400 font-mono">AUTHORIZED PERSONNEL ONLY</p>
        </div>

        {#if errorMessage}
            <div class="mb-6 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm text-center font-mono">
                {errorMessage}
            </div>
        {/if}

        <form on:submit={handleLogin} class="relative z-10 flex flex-col gap-5">
            <div>
                <label for="email" class="block text-xs font-bold text-gray-400 tracking-widest mb-2">EMAIL ADDRESS</label>
                <input type="email" id="email" bind:value={email} required class="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono" placeholder="admin@storagenexus.com" />
            </div>

            <div>
                <label for="password" class="block text-xs font-bold text-gray-400 tracking-widest mb-2">PASSWORD</label>
                <input type="password" id="password" bind:value={password} required class="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono" placeholder="••••••••" />
            </div>

            <button type="submit" disabled={isLoading} class="mt-4 w-full py-3 bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 rounded-xl font-bold tracking-widest hover:bg-cyan-500/30 transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.2)] disabled:opacity-50 disabled:cursor-not-allowed">
                {isLoading ? 'AUTHENTICATING...' : 'ACCESS SYSTEM'}
            </button>
        </form>
    </div>
</div>