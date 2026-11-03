local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local ContentProvider = game:GetService("ContentProvider")

local player = Players.LocalPlayer
local remote = ReplicatedStorage:WaitForChild("RigJumpscare")

-- SETTINGS
local RIG_NAME = "Rig" -- Your rig's exact Workspace name

local ANIMATION_ID = "rbxassetid://00000000000"
-- Leave blank for no animation

local SOUND_ID = "rbxassetid://00000000000"
local VOLUME = 1

-- Duration comes from the normal Script inside the rig
local CAMERA_DISTANCE = 2.5
local CAMERA_HEIGHT = 0
local JUMPSCARE_FOV = 45

local SHAKE_STRENGTH = 0.12
local SHAKE_ROTATION = 3

-- Change to 180 if the camera faces the back of the head
local FACE_ANGLE = 0

local BIND_NAME = "RigJumpscareCamera"

local rig = workspace:WaitForChild(RIG_NAME)
local random = Random.new()

local active = false
local jumpscareTrack

local sound = Instance.new("Sound")
sound.Name = "RigJumpscareSound"
sound.SoundId = SOUND_ID
sound.Volume = VOLUME
sound.Parent = SoundService

-- Save the rig's original joint positions before animating
local originalJoints = {}

for _, joint in rig:GetDescendants() do
	if joint:IsA("Motor6D") then
		originalJoints[joint] = {
			Transform = joint.Transform,
			C0 = joint.C0,
			C1 = joint.C1,
		}
	end
end

local function resetJoints()
	for joint, original in originalJoints do
		if joint.Parent then
			joint.Transform = original.Transform
			joint.C0 = original.C0
			joint.C1 = original.C1
		end
	end
end

-- Prepare animation ahead of time
if ANIMATION_ID ~= "" then
	local controller = rig:FindFirstChildOfClass("Humanoid")
		or rig:FindFirstChildOfClass("AnimationController")

	if controller then
		local animator = controller:WaitForChild("Animator")

		local animation = Instance.new("Animation")
		animation.AnimationId = ANIMATION_ID

		local success, message = pcall(function()
			ContentProvider:PreloadAsync({animation})

			jumpscareTrack = animator:LoadAnimation(animation)
			jumpscareTrack.Priority = Enum.AnimationPriority.Action4
			jumpscareTrack.Looped = true
		end)

		animation:Destroy()

		if not success then
			warn("Could not load jumpscare animation:", message)
		end
	else
		warn("Rig needs a Humanoid or AnimationController.")
	end
end

local function hidePlayers()
	local saved = {}
	local connections = {}

	local function hidePart(part)
		if part:IsA("BasePart") and saved[part] == nil then
			saved[part] = part.LocalTransparencyModifier
			part.LocalTransparencyModifier = 1
		end
	end

	local function hideCharacter(character)
		table.insert(
			connections,
			character.DescendantAdded:Connect(hidePart)
		)

		for _, part in character:GetDescendants() do
			hidePart(part)
		end
	end

	local function watchPlayer(otherPlayer)
		table.insert(
			connections,
			otherPlayer.CharacterAdded:Connect(hideCharacter)
		)

		if otherPlayer.Character then
			hideCharacter(otherPlayer.Character)
		end
	end

	table.insert(
		connections,
		Players.PlayerAdded:Connect(watchPlayer)
	)

	for _, otherPlayer in Players:GetPlayers() do
		watchPlayer(otherPlayer)
	end

	local function keepHidden()
		for part in saved do
			if part.Parent then
				part.LocalTransparencyModifier = 1
			end
		end
	end

	local function restore()
		for _, connection in connections do
			connection:Disconnect()
		end

		for part, transparency in saved do
			if part.Parent then
				part.LocalTransparencyModifier = transparency
			end
		end
	end

	return keepHidden, restore
end

remote.OnClientEvent:Connect(function(head, duration)
	if active then
		return
	end

	if typeof(head) ~= "Instance"
		or not head:IsA("BasePart")
		or not head:IsDescendantOf(rig) then
		return
	end

	local camera = workspace.CurrentCamera

	if not camera then
		return
	end

	duration = typeof(duration) == "number" and duration or 2
	active = true

	local oldType = camera.CameraType
	local oldSubject = camera.CameraSubject
	local oldCFrame = camera.CFrame
	local oldFOV = camera.FieldOfView

	local keepHidden, restorePlayers = hidePlayers()

	camera.CameraType = Enum.CameraType.Scriptable
	camera.FieldOfView = JUMPSCARE_FOV

	local function updateCamera()
		keepHidden()

		local faceFrame = head.CFrame
			* CFrame.Angles(0, math.rad(FACE_ANGLE), 0)

		local position = head.Position
			\+ faceFrame.LookVector * CAMERA_DISTANCE
			\+ faceFrame.UpVector * CAMERA_HEIGHT

		local target = CFrame.lookAt(
			position,
			head.Position,
			faceFrame.UpVector
		)

		local shake = CFrame.new(
			random:NextNumber(-1, 1) * SHAKE_STRENGTH,
			random:NextNumber(-1, 1) * SHAKE_STRENGTH,
			0
		) * CFrame.Angles(
			math.rad(random:NextNumber(-1, 1) * SHAKE_ROTATION),
			math.rad(random:NextNumber(-1, 1) * SHAKE_ROTATION),
			math.rad(random:NextNumber(-1, 1) * SHAKE_ROTATION)
		)

		camera.CFrame = target * shake
	end

	local started = os.clock()
	local finished = false
	local renderError

	local function render()
		if finished then
			return
		end

		if os.clock() - started >= duration
			or not head:IsDescendantOf(workspace)
			or workspace.CurrentCamera ~= camera then
			finished = true
			return
		end

		local success, message = pcall(updateCamera)

		if not success then
			renderError = message
			finished = true
		end
	end

	if jumpscareTrack then
		jumpscareTrack.Looped = true
		jumpscareTrack:Play(0, 1, 1)
		jumpscareTrack.TimePosition = 0
	end

	render()

	sound:Stop()
	sound.TimePosition = 0
	sound:Play()

	RunService:BindToRenderStep(
		BIND_NAME,
		Enum.RenderPriority.Camera.Value + 1,
		render
	)

	while not finished do
		RunService.Heartbeat:Wait()
	end

	-- End camera and sound
	RunService:UnbindFromRenderStep(BIND_NAME)
	sound:Stop()

	-- Use a short fade instead of Stop(0)
	if jumpscareTrack then
		jumpscareTrack:Stop(0.1)
	end

	restorePlayers()

	camera.CFrame = oldCFrame
	camera.FieldOfView = oldFOV

	local character = player.Character
	local humanoid = character
		and character:FindFirstChildOfClass("Humanoid")

	if oldSubject and oldSubject.Parent then
		camera.CameraSubject = oldSubject
	elseif humanoid then
		camera.CameraSubject = humanoid
	end

	camera.CameraType = oldType

	-- Let the animation finish fading, then reset its joints
	task.wait(0.15)

	for _ = 1, 3 do
		RunService.PreSimulation:Wait()
		resetJoints()
	end

	active = false

	if renderError then
		warn("Jumpscare camera error:", renderError)
	end
end)

task.spawn(function()
	pcall(function()
		ContentProvider:PreloadAsync({sound})
	end)
end)
