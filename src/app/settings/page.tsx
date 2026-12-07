'use client'
import React, { useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Dialog, Toast } from 'radix-ui'
import { useEffect, useState } from 'react'
import { useFormState } from 'react-dom'
import { signIn } from 'next-auth/react'
import getSessionUserInfo from '@/actions/getSessionUserInfo'
import updateUser from '@/actions/updateUser'
import SettingsModals from '@/components/SettingsModals'
import getSessionUser from '@/actions/getSessionUser'
import updateUserAvatar from '@/actions/updateUserAvatar'
import updateUserBanner from '@/actions/updateUserBanner'
import compressImage from '@/util/compressImage'

// Max size of the image selected by the user, before compressing it (phone photos are usually 5-15 MB)
const MAX_ORIGINAL_SIZE = 30 * 1024 * 1024

export default function Settings() {
    const router = useRouter()
    const [userInfo, setUserInfo] = useState<any[]>([])
    const [state, formAction] = useFormState<{ error?: string; success?: string }, FormData>(handleUpdateUser, { success: undefined, error: undefined })
    const [chooseMode, setChooseMode] = useState<'avatar' | 'banner' | 'deleteUser' | 'disconnectSteam'>('avatar')

    const [selectedAvatar, setSelectedAvatar] = useState<File>()
    const [avatarUrl, setAvatarUrl] = useState<string>("")
    const [selectedBanner, setSelectedBanner] = useState<File>()
    const [bannerUrl, setBannerUrl] = useState<string>("")
    const [matchmakingEnabled, setMatchmakingEnabled] = useState<boolean>(false)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    // Compressed images that are uploaded when saving (refs, so the save function always sees the last ones)
    const compressedAvatar = useRef<File | null>(null)
    const compressedBanner = useRef<File | null>(null)

    // Toast notification state
    const [open, setOpen] = useState(false)
    const timerRef = useRef(0)
    useEffect(() => {
        return () => clearTimeout(timerRef.current)
    }, [])

    useEffect(() => {
        const getUserInfoSession = async () => {
            const session = await getSessionUser()
            if (session) {
                // Own private data (email, Steam id...), only available for the logged user
                const userInfo = await getSessionUserInfo()
                setUserInfo(userInfo)
                setAvatarUrl(userInfo[0].user_avatar ? `https://media.statrix.app/avatars/${userInfo[0].user_id}/${userInfo[0].user_avatar}` : "/avatarImages/avatar_default.jpg")
                setBannerUrl(userInfo[0].user_banner ? `https://media.statrix.app/banners/${userInfo[0].user_id}/${userInfo[0].user_banner}` : "/bannerImages/banner_default.jpg")
                setMatchmakingEnabled(userInfo[0].matchmaking_enabled === true)
            }
        }
        getUserInfoSession()
    }, [])

    // If the url has a section (like /settings#connections), we scroll to it when the form is shown.
    // The browser can't do it by itself because the form is rendered after loading the user info
    useEffect(() => {
        if (userInfo.length === 0 || !window.location.hash) return
        const section = document.getElementById(window.location.hash.substring(1))
        section?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, [userInfo])

    async function handleConnectSteam() {
        // Redirect the user to the Steam login page. It's a full page navigation and not router.push:
        // the route redirects to another domain, and the Next.js router is meant for pages of the app
        window.location.href = '/api/steam/login'
    }

    // Checks the selected image and compresses it in the browser, so big phone photos can be uploaded.
    // Returns the compressed image, or null (and shows an error) if the image is not valid
    async function prepareImage(e: React.ChangeEvent<HTMLInputElement>, maxWidth: number, maxHeight: number): Promise<File | null> {
        const file = e.target.files?.[0]
        if (!file) return null

        let error: string | null = null
        let compressed: File | null = null

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            error = "Image must be JPG, PNG or WebP"
        } else if (file.size > MAX_ORIGINAL_SIZE) {
            error = "Image must be smaller than 30 MB"
        } else {
            try {
                compressed = await compressImage(file, maxWidth, maxHeight)
            } catch (err) {
                console.error("Error compressing image:", err)
                error = "This image can't be read. Try with another JPG, PNG or WebP image"
            }
        }

        if (error) {
            window.clearTimeout(timerRef.current)
            timerRef.current = window.setTimeout(() => { setOpen(true) }, 100)
            state.error = error
            e.target.value = ""
            return null
        }
        return compressed
    }

    async function handleInputAvatar(e: React.ChangeEvent<HTMLInputElement>) {
        const compressed = await prepareImage(e, 1024, 1024)
        compressedAvatar.current = compressed
        if (compressed) setSelectedAvatar(compressed)
    }

    async function handleInputBanner(e: React.ChangeEvent<HTMLInputElement>) {
        const compressed = await prepareImage(e, 2560, 2560)
        compressedBanner.current = compressed
        if (compressed) setSelectedBanner(compressed)
    }

    // Display the selected Avatar to the img before saving
    useEffect(() => {
        let fileReader: FileReader
        let isCancel: boolean = false

        if (selectedAvatar) {
            fileReader = new FileReader()
            fileReader.onload = (e:any) => {
                const { result } = e.target
                if (result && !isCancel) {
                    setAvatarUrl(result)
                }
            }
            fileReader.readAsDataURL(selectedAvatar)
        }
        return () => {
            isCancel = true
            if (fileReader && fileReader.readyState === 1) {
                fileReader.abort()
            }
        }
    }, [selectedAvatar])

    // Display the selected Banner to the img before saving
    useEffect(() => {
        let fileReader: FileReader
        let isCancel: boolean = false

        if (selectedBanner) {
            fileReader = new FileReader()
            fileReader.onload = (e:any) => {
                const { result } = e.target
                if (result && !isCancel) {
                    setBannerUrl(result)
                }
            }
            fileReader.readAsDataURL(selectedBanner)
        }
        return () => {
            isCancel = true
            if (fileReader && fileReader.readyState === 1) {
                fileReader.abort()
            }
        }
    }, [selectedBanner])

    // Save the new user settings
    // The toast is shown when the save has finished (state changes), not when the button is clicked
    async function handleUpdateUser(prevState: { error?: string; success?: string }, formData: FormData) {
        setIsSaving(true)
        try {
            // The form has the original files of the image inputs. They are not needed to update the user data,
            // and phone photos can be bigger than the upload limit, so they are removed (the compressed ones are sent below)
            formData.delete('avatarFile')
            formData.delete('bannerFile')

            const isGoogleUser = !!userInfo[0].user_google_id
            if (isGoogleUser) {
                formData.set('userEmail', userInfo[0].user_email)
            }

            const response = await updateUser(prevState, formData)
            if (response?.error) {
                return { error: response.error }
            }

            // The images are uploaded before refreshing the session, because signIn('google') leaves the page
            const imageError = await uploadSelectedImages()
            if (imageError) {
                return { error: imageError }
            }

            if (isGoogleUser) {
                if (userInfo[0].user_name !== formData.get('userName')) {
                    await signIn('google')
                }
            } else {
                await signIn('credentials', {
                    userNameLogIn: formData.get('userName'),
                    trigger: 'updateUser',
                    redirect: false,
                })
            }

            return { success: 'Settings updated successfully' }
        } catch (error) {
            console.error("Error saving settings:", error)
            return { error: "Something went wrong saving your settings. Try again." }
        } finally {
            setIsSaving(false)
        }
    }

    // Uploads the compressed avatar and banner, if the user has selected new ones. Returns an error message or null
    async function uploadSelectedImages(): Promise<string | null> {
        if (compressedAvatar.current) {
            const avatarData = new FormData()
            avatarData.set('avatarFile', compressedAvatar.current)
            const result = await updateUserAvatar(avatarData)
            if (!result.success) return result.message
            compressedAvatar.current = null
        }
        if (compressedBanner.current) {
            const bannerData = new FormData()
            bannerData.set('bannerFile', compressedBanner.current)
            const result = await updateUserBanner(bannerData)
            if (!result.success) return result.message
            compressedBanner.current = null
        }
        return null
    }

    // When a save finishes, the toast shows its result
    useEffect(() => {
        if (!state.success && !state.error) return
        setOpen(false)
        window.clearTimeout(timerRef.current)
        timerRef.current = window.setTimeout(() => { setOpen(true) }, 100)
    }, [state])

    return userInfo.map((item: any, ident: number) => (
        <section className="relative w-full flex text-white justify-center py-20" key={ident}>
            <Toast.Provider>
                <Dialog.Root>
                    <Dialog.Portal>
                        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
                        <Dialog.Title className="DialogTitle"></Dialog.Title>
                        <Dialog.Description className="DialogDescription"></Dialog.Description>
                        <Dialog.Content
                            className={`fixed w-full p-2 md:w-4/5 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg shadow-xl
                        data-[state=open]:animate-[dialog-content-show_200ms] data-[state=closed]:animate-[dialog-content-hide_200ms]`}>
                            <SettingsModals
                                chooseMode={chooseMode}
                            />
                        </Dialog.Content>
                    </Dialog.Portal>
                    <div className="w-full md:w-4/5 lg:w-3/5 2xl:w-2/5 flex flex-col bg-gray-800 bg-zinc-900/80 rounded-lg overflow-hidden">
                        <form className="w-full relative rounded-sm outline-gray-700" action={formAction}>
                            <div className="relative h-40 w-full sm:h-56">
                                {/* Banner image */}
                                <img src={bannerUrl} className="h-full w-full object-cover" alt="Profile banner preview" />
                                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/25 to-black/10" />
                                <label className="absolute right-4 top-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white backdrop-blur transition hover:border-green-400/60 hover:bg-black/70">
                                    <span aria-hidden="true">✦</span> Change banner
                                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" id="bannerFile" name="bannerFile" onChange={handleInputBanner} />
                                </label>
                                <div className="absolute bottom-0 left-6 translate-y-1/2 sm:left-6">
                                {/* Avatar image */}
                                    <label className="group relative block h-28 w-28 cursor-pointer overflow-hidden rounded-full border-4 border-zinc-900 bg-zinc-800 shadow-xl sm:h-32 sm:w-32">
                                        <img src={avatarUrl} alt="Profile avatar preview" className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-60" />
                                        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold opacity-0 transition group-hover:opacity-100">Change</span>
                                        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" id="avatarFile" name="avatarFile" onChange={handleInputAvatar} />
                                    </label>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4 w-full px-4 pt-16 sm:pt-8">
                                <div className="ml-auto flex items-center space-x-4">
                                    <button disabled={isSaving}
                                        className="text-sm text-white px-4 py-1 rounded-lg bg-linear-to-r from-green-500 to-lime-500 hover:from-green-500 hover:to-lime-600 transition duration-300 disabled:opacity-60 disabled:cursor-wait">
                                        {isSaving ? "Saving..." : "Save changes"}
                                    </button>
                                </div>
                                <div>
                                    <p className="text-gray-400">User name</p>
                                    <input
                                        type="text"
                                        name="userName"
                                        maxLength={16}
                                        placeholder='Your username'
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_name}/>
                                </div>
                                <div>
                                    <p className="text-gray-400">Bio</p>
                                    <textarea
                                        rows={4}
                                        name="userBio"
                                        maxLength={200}
                                        placeholder='Explain something about you'
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15 resize-none"
                                        defaultValue={item.user_bio}/>
                                </div>
                                <div>
                                    <p className="text-gray-400">Email</p>
                                    <input
                                        type="userEmail"
                                        name="userEmail"
                                        maxLength={35}
                                        placeholder='Your email'
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_email}/>
                                </div>
                                <div>
                                    <p className="text-gray-400">Location</p>
                                    <input
                                        type="text"
                                        name="userLocation"
                                        maxLength={35}
                                        placeholder='Where are you from?'
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_location}/>
                                </div>

                                <h3 className="font-bold text-gray-400 mt-4">Social links</h3>
                                <div className="flex items-center space-x-2">
                                    <img src="/staticImages/icon_steam_gray.png" alt="Steam icon" className="w-8 h-8" />
                                    <p className="hidden sm:flex w-32">Steam</p>
                                    <input
                                        type="text"
                                        name="userSteam"
                                        maxLength={50}
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_steam_url}
                                        placeholder="steamcommunity.com/id/yourSteamProfile"/>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <img src="/staticImages/icon_twitch_gray.png" alt="Twitch icon" className="w-8 h-8" />
                                    <p className="hidden sm:flex w-32">Twitch</p>
                                    <input
                                        type="text"
                                        name="userTwitch"
                                        maxLength={50}
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_twitch}
                                        placeholder="twitch.tv/yourTwitchChannel"/>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <img src="/staticImages/icon_x_gray.png" alt="X icon" className="w-8 h-8" />
                                    <p className="hidden sm:flex w-32">X Account</p>
                                    <input
                                        type="text"
                                        name="userX"
                                        maxLength={50}
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_x}
                                        placeholder="x.com/your-X-user"/>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <img src="/staticImages/icon_web_gray.png" alt="Web icon" className="w-8 h-8" />
                                    <p className="hidden sm:flex w-32">Web Page</p>
                                    <input
                                        type="text"
                                        name="userWebpage"
                                        maxLength={50}
                                        className="w-full rounded-lg border border-white/10 bg-zinc-950/80 p-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
                                        defaultValue={item.user_webpage}
                                        placeholder="your-site.com"
                                    />
                                </div>

                                {/* The id is used by the links to /settings#connections (scroll-mt leaves room for the navbar) */}
                                <h3 id="connections" className="text-xl font-bold text-gray-400 mt-4 scroll-mt-28">Connections</h3>
                                <div className="flex space-x-4 items-center">
                                    <img src="/staticImages/icon_steam_gray.png" alt="Steam icon" className="w-8 h-8" />
                                    <div className="flex flex-col">
                                        <p className="hidden sm:flex w-32">Steam</p>
                                        <p className="text-gray-400 text-sm">Connect your Steam account to import your games</p>
                                    </div>

                                    {/* Connect Steam account */}
                                    {!userInfo[0].user_steam_id && (
                                        <button onClick={handleConnectSteam}
                                            className="ml-auto flex items-center space-x-1 rounded-sm text-gray-400 border border-gray-400 px-2 py-1 transition hover:text-white hover:bg-zinc-800">
                                            <svg width="16px" height="16px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff"><g id="SVGRepo_bgCarrier" strokeWidth="0"></g><g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g><g id="SVGRepo_iconCarrier">{' '}<path d="M9.16488 17.6505C8.92513 17.8743 8.73958 18.0241 8.54996 18.1336C7.62175 18.6695 6.47816 18.6695 5.54996 18.1336C5.20791 17.9361 4.87912 17.6073 4.22153 16.9498C3.56394 16.2922 3.23514 15.9634 3.03767 15.6213C2.50177 14.6931 2.50177 13.5495 3.03767 12.6213C3.23514 12.2793 3.56394 11.9505 4.22153 11.2929L7.04996 8.46448C7.70755 7.80689 8.03634 7.47809 8.37838 7.28062C9.30659 6.74472 10.4502 6.74472 11.3784 7.28061C11.7204 7.47809 12.0492 7.80689 12.7068 8.46448C13.3644 9.12207 13.6932 9.45086 13.8907 9.7929C14.4266 10.7211 14.4266 11.8647 13.8907 12.7929C13.7812 12.9825 13.6314 13.1681 13.4075 13.4078M10.5919 10.5922C10.368 10.8319 10.2182 11.0175 10.1087 11.2071C9.57284 12.1353 9.57284 13.2789 10.1087 14.2071C10.3062 14.5492 10.635 14.878 11.2926 15.5355C11.9502 16.1931 12.279 16.5219 12.621 16.7194C13.5492 17.2553 14.6928 17.2553 15.621 16.7194C15.9631 16.5219 16.2919 16.1931 16.9495 15.5355L19.7779 12.7071C20.4355 12.0495 20.7643 11.7207 20.9617 11.3787C21.4976 10.4505 21.4976 9.30689 20.9617 8.37869C20.7643 8.03665 20.4355 7.70785 19.7779 7.05026C19.1203 6.39267 18.7915 6.06388 18.4495 5.8664C17.5212 5.3305 16.3777 5.3305 15.4495 5.8664C15.2598 5.97588 15.0743 6.12571 14.8345 6.34955" stroke="#ffffff" strokeWidth="2" strokeLinecap="round"></path>{' '}</g></svg>
                                            <p>Connect</p>
                                        </button>
                                    )}
                                    {/* Import Steam games */}
                                    {userInfo[0].user_steam_id && (
                                        <div className="flex ml-auto items-center space-x-2" id="steamConnected">
                                            <Link href="/importSteamGames"
                                                className="flex space-x-1 items-center text-white px-2 py-1 rounded-sm bg-linear-to-r from-green-500 to-lime-500 hover:from-green-500 hover:to-lime-600 transition duration-300">
                                                <svg width="18px" height="18px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" strokeWidth="0"></g><g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g><g id="SVGRepo_iconCarrier">{' '}<path d="M12 14L11.2929 14.7071L12 15.4142L12.7071 14.7071L12 14ZM13 5C13 4.44772 12.5523 4 12 4C11.4477 4 11 4.44771 11 5L13 5ZM6.29289 9.70711L11.2929 14.7071L12.7071 13.2929L7.70711 8.29289L6.29289 9.70711ZM12.7071 14.7071L17.7071 9.70711L16.2929 8.29289L11.2929 13.2929L12.7071 14.7071ZM13 14L13 5L11 5L11 14L13 14Z" fill="#ffffff"></path>{' '}<path d="M5 16L5 17C5 18.1046 5.89543 19 7 19L17 19C18.1046 19 19 18.1046 19 17V16" stroke="#ffffff" strokeWidth="2"></path>{' '}                                                    </g></svg>
                                                <p>Import</p>
                                            </Link>
                                            <Dialog.Trigger
                                                asChild
                                                onClick={() => setChooseMode('disconnectSteam')}
                                                className="ml-auto flex items-center space-x-1 rounded-sm text-gray-400 cursor-pointer border border-gray-400 px-2 py-1 transition hover:text-white hover:bg-zinc-800">
                                                <p>Disconnect</p>
                                            </Dialog.Trigger>
                                        </div>
                                    )}
                                </div>

                                {/* Matchmaking */}
                                <h3 className="text-xl font-bold text-gray-400 mt-4">Matchmaking</h3>
                                <div className="flex space-x-4 items-center">
                                    <div className="flex flex-col">
                                        <p>Appear in Match</p>
                                        <p className="text-gray-400 text-sm">Other players with games in common can find you and you can find them</p>
                                    </div>
                                    {/* Checkbox of the form with the look of a switch. It's saved with the Save changes button */}
                                    <label className="ml-auto shrink-0 relative w-12 h-7 cursor-pointer">
                                        <input type="checkbox" role="switch" name="matchmakingEnabled" aria-label="Appear in Match" className="peer sr-only"
                                            checked={matchmakingEnabled} onChange={(e) => setMatchmakingEnabled(e.target.checked)} />
                                        <span className="absolute inset-0 rounded-full bg-zinc-700 transition peer-checked:bg-green-500 peer-focus-visible:ring-2 peer-focus-visible:ring-green-400" />
                                        <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                                    </label>
                                </div>

                                {/* Danger zone */}
                                <h3 className="font-bold text-red-500 mt-8">Danger zone</h3>
                                <p className="text-gray-400 text-sm">Was created {item.user_creationdate.toLocaleDateString()}</p>
                                <div className="mb-8 bg-red-500/10 px-3 py-4 border border-red-400/50 rounded-lg">
                                    <Dialog.Trigger onClick={() => setChooseMode('deleteUser')}>
                                        <span className="rounded-sm text-red-500 border border-red-400/50 px-2 py-1 transition hover:text-white hover:bg-zinc-800">
                                            Delete account
                                        </span>
                                    </Dialog.Trigger>
                                </div>
                            </div>
                        </form>
                    </div>
                </Dialog.Root>

                <Toast.Root className={`animate-slide-left flex flex-col fixed top-17 right-5 sm:right-15 text-white rounded shadow-green-500/30 border-green-600 p-2 
                    ${state?.error ? 'cardReviewRed' : state?.success ? 'cardReviewGreen' : ''}`} open={open} onOpenChange={setOpen}>
                    <Toast.Description asChild>
                        <div className="text-sm">
                            {/* Error message */}
                            {state?.error && <div className="flex items-center space-x-2">
                                <img src="/staticImages/icon_error_circle.png" alt="Error icon" className="w-5 h-5" />
                                <p>{state.error}</p></div>}
                            {/* Success message */}
                            {state?.success && <div className="flex items-center space-x-2">
                                <img src="/staticImages/icon_tick_circle.png" alt="Success icon" className="w-5 h-5" />
                                <p>{state.success}</p></div>}
                        </div>
                    </Toast.Description>
                    <Toast.Close />
                </Toast.Root>
                <Toast.Viewport />
            </Toast.Provider>
        </section>
    ))
}