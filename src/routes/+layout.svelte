<script>
    import './layout.css';
    import { onMount } from 'svelte';
    import { auth } from '$lib/firebase';
    import { onAuthStateChanged, signOut } from 'firebase/auth';
    import { goto } from '$app/navigation';
    import { page } from '$app/stores';

    let user = $state(null);
    let authInitialized = $state(false);

    onMount(() => {
        // Satpam Firebase berjaga 24 jam mengecek siapa yang masuk
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            user = currentUser;
            authInitialized = true;

            // Jika belum login, dan mencoba masuk ke dashboard, tendang ke /login
            if (!user && $page.url.pathname !== '/login') {
                goto('/login');
            }
            // Jika SUDAH login, tapi iseng buka /login, kembalikan ke dashboard
            if (user && $page.url.pathname === '/login') {
                goto('/');
            }
        });
        return () => unsubscribe();
    });

    // Fungsi tombol Logout
    async function handleLogout() {
        await signOut(auth);
    }
</script>

{#if !authInitialized}
    <div class="min-h-screen bg-slate-900 flex justify-center items-center">
        <div class="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
{:else}
    <div class="min-h-screen bg-slate-900 text-white bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black">
        
        {#if user}
        <nav class="sticky top-0 z-50 backdrop-blur-md bg-white/5 border-b border-white/10 px-6 py-4 shadow-xl">
            <div class="flex justify-between items-center max-w-7xl mx-auto">
                <div class="flex items-center gap-3">
                    <div class="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                    <h1 class="text-xl font-bold tracking-widest text-cyan-400">STORAGE<span class="text-white">NEXUS</span></h1>
                </div>
                
                <div class="flex items-center gap-6">
                    <span class="px-4 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-bold tracking-widest border border-emerald-500/30 uppercase">
                        {user.email}
                    </span>
                    <button on:click={handleLogout} class="text-sm font-semibold text-gray-400 hover:text-cyan-400 transition-colors tracking-widest">LOGOUT</button>
                </div>
            </div>
        </nav>
        {/if}

        <main class="max-w-7xl mx-auto p-6 mt-4">
            <slot /> </main>
    </div>
{/if}