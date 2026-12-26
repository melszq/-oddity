const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions
  ]
});

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check if ODDITY is online"),

  new SlashCommandBuilder()
    .setName("announce")
    .setDescription("Publish an official ODDITY announcement")
    .addChannelOption(option =>
      option.setName("channel")
        .setDescription("Announcement channel")
        .setRequired(true))
    .addStringOption(option =>
      option.setName("message")
        .setDescription("Announcement content")
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Host an ODDITY giveaway")
    .addStringOption(option =>
      option.setName("prize")
        .setDescription("Giveaway prize")
        .setRequired(true))
    .addIntegerOption(option =>
      option.setName("minutes")
        .setDescription("Giveaway duration in minutes")
        .setMinValue(1)
        .setMaxValue(10080)
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(command => command.toJSON());

client.once("ready", async () => {
  console.log(`${client.user.tag} is online!`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationCommands(client.user.id),
    { body: commands }
  );

  console.log("ODDITY commands registered successfully.");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply("♡ ODDITY is online and ready!");
  }

  if (interaction.commandName === "announce") {
    const channel = interaction.options.getChannel("channel");
    const message = interaction.options.getString("message");

    if (!channel.isTextBased() || !channel.send) {
      return interaction.reply({
        content: "This channel cannot receive messages.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("#eeb6d8")
      .setTitle("✧ ODDITY OFFICIAL ANNOUNCEMENT")
      .setDescription(message)
      .setFooter({ text: "ODDITY • Official Updates" })
      .setTimestamp();

    await channel.send({ embeds: [embed] });

    return interaction.reply({
      content: "Your announcement has been published! ♡",
      ephemeral: true
    });
  }

  if (interaction.commandName === "giveaway") {
    const prize = interaction.options.getString("prize");
    const minutes = interaction.options.getInteger("minutes");

    const embed = new EmbedBuilder()
      .setColor("#eeb6d8")
      .setTitle("🎀 ODDITY GIVEAWAY")
      .setDescription(
        `**Prize:** ${prize}\n\n` +
        "React with 🎉 to enter!\n" +
        `**Ends in:** ${minutes} minutes.`
      )
      .setFooter({ text: "ODDITY • Good luck, everyone!" })
      .setTimestamp();

    const message = await interaction.channel.send({
      embeds: [embed]
    });

    await message.react("🎉");

    await interaction.reply({
      content: "Your giveaway is now live! 🎀",
      ephemeral: true
    });

    setTimeout(async () => {
      try {
        const updated = await message.fetch();
        const reaction = updated.reactions.cache.get("🎉");

        if (!reaction) return;

        const users = await reaction.users.fetch();
        const participants = users.filter(user => !user.bot);

        if (participants.size === 0) {
          return message.reply("The giveaway ended with no participants. ♡");
        }

        const winner = participants.random();

        await message.reply(
          `🎉 Congratulations ${winner}!\nYou won **${prize}**!`
        );

      } catch (error) {
        console.error("Giveaway error:", error);
      }
    }, minutes * 60 * 1000);
  }
});

client.login(process.env.DISCORD_TOKEN);
