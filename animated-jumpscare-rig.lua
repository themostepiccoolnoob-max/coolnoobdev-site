local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local rig = script.Parent
local head = rig:WaitForChild("Head")

-- SETTINGS
local DURATION = 2 -- Match the LocalScript
local COOLDOWN = 5
local KILL_AFTER_JUMPSCARE = true

local remote = ReplicatedStorage:FindFirstChild("RigJumpscare")

if not remote then
	remote = Instance.new("RemoteEvent")
	remote.Name = "RigJumpscare"
	remote.Parent = ReplicatedStorage
end

-- Create the Animator on the server
local controller = rig:FindFirstChildOfClass("Humanoid")
	or rig:FindFirstChildOfClass("AnimationController")

if controller and not controller:FindFirstChildOfClass("Animator") then
	local animator = Instance.new("Animator")
	animator.Parent = controller
end

local lastTriggered = {}
local rigBusy = false

local function getPlayerFromHit(hit)
	local current = hit

	while current and current ~= workspace do
		if current:IsA("Model") then
			local player = Players:GetPlayerFromCharacter(current)

			if player then
				return player, current
			end
		end

		current = current.Parent
	end
end

local function onTouched(hit)
	if rigBusy then
		return
	end

	local player, character = getPlayerFromHit(hit)

	if not player then
		return
	end

	local humanoid = character:FindFirstChildOfClass("Humanoid")

	if not humanoid or humanoid.Health <= 0 then
		return
	end

	local now = os.clock()

	if lastTriggered[player]
		and now - lastTriggered[player] < COOLDOWN then
		return
	end

	lastTriggered[player] = now
	rigBusy = true

	remote:FireClient(player, head, DURATION)

	task.delay(DURATION, function()
		if KILL_AFTER_JUMPSCARE
			and player.Character == character
			and humanoid.Health > 0 then
			humanoid.Health = 0
		end

		rigBusy = false
	end)
end

local function connectPart(part)
	if part:IsA("BasePart") then
		part.CanTouch = true
		part.Touched:Connect(onTouched)
	end
end

for _, descendant in rig:GetDescendants() do
	connectPart(descendant)
end

rig.DescendantAdded:Connect(connectPart)

Players.PlayerRemoving:Connect(function(player)
	lastTriggered[player] = nil
end)
